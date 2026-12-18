<?php

declare(strict_types=1);

use Medoo\Medoo;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

function json(Response $res, array $data, int $code = 200): Response
{
    $res->getBody()->write((string) json_encode($data));
    return $res->withHeader('Content-Type', 'application/json')->withStatus($code);
}

function verifySecret(string $plain, string $stored): bool
{
    if ($plain === '' || $stored === '') {
        return false;
    }
    // Older deployments stored employee PINs as plaintext. Accept that
    // legacy format while preserving password_hash verification for new rows.
    if (preg_match('/^\d{4}$/', $stored)) {
        return hash_equals($stored, $plain);
    }
    return password_verify($plain, $stored);
}

function bearerToken(Request $req): string
{
    $header = trim($req->getHeaderLine('Authorization'));
    if (preg_match('/^Bearer\s+(.+)$/i', $header, $matches)) {
        return trim($matches[1]);
    }
    return '';
}

function bearerUser(Medoo $db, Request $req): ?array
{
    $token = bearerToken($req);
    if ($token === '') {
        return null;
    }

    $record = $db->get('auth_tokens', '*', ['token_hash' => hash('sha256', $token)]);
    if (!is_array($record) || !$record) {
        return null;
    }
    if (!empty($record['revoked_at'])) {
        return null;
    }
    if (strtotime((string) $record['expires_at']) <= time()) {
        return null;
    }

    $user = $db->get('users', ['id', 'username', 'name', 'role', 'status'], ['id' => $record['user_id']]);
    if (!is_array($user) || !$user || ($user['status'] ?? '') !== 'Active') {
        return null;
    }
    return $user;
}

function authToken(): string
{
    return rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
}

function findVisitor(Medoo $db, string $token = '', string $ref = ''): ?array
{
    if ($token !== '') {
        $row = $db->get('visitors', '*', ['qrToken' => $token]);
        if (is_array($row) && $row) {
            return $row;
        }
    }
    if ($ref !== '') {
        $row = $db->get('visitors', '*', ['ref' => $ref]);
        if (is_array($row) && $row) {
            return $row;
        }
    }
    return null;
}

function employeeRecord(array $row): array
{
    return [
        'id'       => (string) $row['employee_id'],
        'initials' => (string) $row['initials'],
        'name'     => (string) $row['name'],
        'email'    => (string) ($row['email'] ?? ''),
        'role'     => (string) $row['role'],
        'status'   => (string) $row['status'],
    ];
}
