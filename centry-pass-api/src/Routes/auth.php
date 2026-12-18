<?php

declare(strict_types=1);

use Medoo\Medoo;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Routing\RouteCollectorProxy;

return function (RouteCollectorProxy $group, Medoo $db): void {
    $group->post('/sign-in', function (Request $req, Response $res) use ($db): Response {
        $body = (array) $req->getParsedBody();
        $username = strtolower(trim((string) ($body['username'] ?? '')));
        $password = (string) ($body['password'] ?? '');

        if ($username === '' || $password === '') {
            return json($res, [
                'success' => false,
                'message' => 'Username and password are required.',
            ], 400);
        }

        $user = $db->get('users', '*', ['username' => $username]);
        if (!$user || !verifySecret($password, (string) $user['password'])) {
            return json($res, [
                'success' => false,
                'code' => 'invalid_credentials',
                'message' => 'Invalid username or password.',
            ], 401);
        }

        if (($user['status'] ?? '') !== 'Active') {
            return json($res, [
                'success' => false,
                'code' => 'inactive_account',
                'message' => 'This account is inactive. Contact an administrator.',
            ], 403);
        }

        if (password_needs_rehash((string) $user['password'], PASSWORD_DEFAULT)) {
            $db->update('users', [
                'password' => password_hash($password, PASSWORD_DEFAULT),
            ], ['id' => $user['id']]);
        }

        $token = authToken();
        $db->insert('auth_tokens', [
            'token_hash' => hash('sha256', $token),
            'user_id' => (int) $user['id'],
            'expires_at' => date('Y-m-d H:i:s', time() + 28800),
        ]);

        return json($res, [
            'success'  => true,
            'id'       => $user['id'],
            'username' => (string) $user['username'],
            'name'     => (string) $user['name'],
            'role'     => (string) $user['role'],
            'token'    => $token,
        ]);
    });

    $group->get('/me', function (Request $req, Response $res) use ($db): Response {
        $user = bearerUser($db, $req);
        if (!$user) {
            return json($res, ['success' => false, 'message' => 'Not authenticated.'], 401);
        }
        return json($res, ['success' => true, 'user' => $user]);
    });

    $group->post('/logout', function (Request $req, Response $res) use ($db): Response {
        $token = bearerToken($req);
        if ($token !== '') {
            $db->update('auth_tokens', ['revoked_at' => date('Y-m-d H:i:s')], [
                'token_hash' => hash('sha256', $token),
            ]);
        }
        return json($res, ['success' => true]);
    });
};