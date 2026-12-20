<?php

declare(strict_types=1);

use Medoo\Medoo;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as Handler;
use Slim\Factory\AppFactory;
use Slim\Routing\RouteCollectorProxy;

require_once __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/../src/Helpers.php';

$app = AppFactory::create();
$app->addBodyParsingMiddleware();
$app->addRoutingMiddleware();
$app->addErrorMiddleware(true, true, true);

$isProduction = isset($_SERVER['HTTP_HOST'])
    && $_SERVER['HTTP_HOST'] === 'centrypass.42web.io';

if ($isProduction) {
    $dbConfig = require __DIR__ . '/../config.production.php';
} else {
    $dbConfig = [
        'host'     => getenv('DB_HOST') ?: '127.0.0.1',
        'database' => getenv('DB_NAME') ?: 'centry',
        'username' => getenv('DB_USER') ?: 'root',
        'password' => getenv('DB_PASS') !== false ? getenv('DB_PASS') : '',
    ];
}

$db = new Medoo([
    'type'     => 'mysql',
    'host'     => $dbConfig['host'],
    'database' => $dbConfig['database'],
    'username' => $dbConfig['username'],
    'password' => $dbConfig['password'],
]);

$allowedOrigins = array_filter(array_map('trim', [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    getenv('APP_ORIGIN') ?: '',
]));

$app->add(function (Request $req, Handler $handler) use ($app, $allowedOrigins): Response {
    $res = $req->getMethod() === 'OPTIONS'
        ? $app->getResponseFactory()->createResponse()
        : $handler->handle($req);

    $origin = $req->getHeaderLine('Origin');
    $originHost = $origin !== '' ? parse_url($origin, PHP_URL_HOST) : null;
    $originPort = $origin !== '' ? parse_url($origin, PHP_URL_PORT) : null;
    $isLanAppOrigin = is_string($originHost)
        && ($originPort === null || (int) $originPort === 5173)
        && (
            filter_var($originHost, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)
            && preg_match('/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/', $originHost . '.')
            || $originHost === 'localhost'
        );

    if ($origin !== '' && (in_array($origin, $allowedOrigins, true) || $isLanAppOrigin)) {
        $res = $res
            ->withHeader('Access-Control-Allow-Origin', $origin)
            ->withHeader('Vary', 'Origin');
    }

    return $res
        ->withHeader('Access-Control-Allow-Credentials', 'true')
        ->withHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        ->withHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
        ->withHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
});

$app->get('/', function (Request $req, Response $res): Response {
    $res->getBody()->write('Hello, World!');
    return $res;
});

$app->group('/api', function (RouteCollectorProxy $group) use ($db): void {
    foreach ([
        __DIR__ . '/../src/Routes/auth.php',
        __DIR__ . '/../src/Routes/security_users.php',
        __DIR__ . '/../src/Routes/employees.php',
        __DIR__ . '/../src/Routes/visitors.php',
    ] as $routeFile) {
        $register = require $routeFile;
        $register($group, $db);
    }
})->add(function (Request $req, Handler $handler) use ($app, $db): Response {
    $path = $req->getUri()->getPath();
    $method = $req->getMethod();

    $public = [
        '/api/sign-in',
        '/api/me',
        '/api/logout',
        '/api/visitors/lookup',
        '/api/visitors/confirm-arrival',
    ];
    if ($path === '/api/visitors' && $method === 'POST') {
        $public[] = $path;
    }
    if (in_array($path, $public, true)) {
        return $handler->handle($req);
    }

    $user = bearerUser($db, $req);
    if (!$user) {
        $response = $app->getResponseFactory()->createResponse(401);
        $response->getBody()->write((string) json_encode([
            'success' => false,
            'message' => 'Authentication required.',
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }

    $role = (string) ($user['role'] ?? '');
    $adminOnly = str_starts_with($path, '/api/security-users')
        || ($path === '/api/employees' && $method !== 'GET')
        || str_starts_with($path, '/api/employees/');
    if ($adminOnly && $role !== 'admin') {
        $response = $app->getResponseFactory()->createResponse(403);
        $response->getBody()->write((string) json_encode([
            'success' => false,
            'message' => 'Forbidden.',
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }

    if (!in_array($role, ['admin', 'security'], true)) {
        $response = $app->getResponseFactory()->createResponse(403);
        $response->getBody()->write((string) json_encode([
            'success' => false,
 'message' => 'Forbidden.',
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }

    return $handler->handle($req);
});

$app->run();