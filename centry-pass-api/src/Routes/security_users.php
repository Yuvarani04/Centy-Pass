<?php

declare(strict_types=1);

use Medoo\Medoo;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Routing\RouteCollectorProxy;

return function (RouteCollectorProxy $group, Medoo $db): void {
    $record = function (array $row): array {
        return [
            'id' => (int) $row['id'],
            'userId' => (int) $row['id'],
            'username' => (string) $row['username'],
            'name' => (string) $row['name'],
            'mobile' => (string) ($row['mobile'] ?? ''),
            'gate' => (string) ($row['gate'] ?? 'Main Gate'),
            'shift' => (string) ($row['shift'] ?? '08:00 - 16:00'),
            'status' => (string) $row['status'],
            'createdAt' => (string) ($row['created_at'] ?? ''),
            'updatedAt' => (string) ($row['updated_at'] ?? ''),
        ];
    };

    $admin = function (Request $req) use ($db): ?array {
        $user = bearerUser($db, $req);
        return $user && ($user['role'] ?? '') === 'admin' ? $user : null;
    };

    $group->get('/security-users', function (Request $req, Response $res) use ($db, $record, $admin): Response {
        if (!$admin($req)) {
            return json($res, ['success' => false, 'message' => 'Administrator access required.'], 403);
        }
        $rows = $db->select('users', '*', ['role' => 'security', 'ORDER' => ['id' => 'DESC']]);
        return json($res, ['success' => true, 'securityUsers' => array_map($record, is_array($rows) ? $rows : [])]);
    });

    $group->post('/security-users', function (Request $req, Response $res) use ($db, $record, $admin): Response {
        if (!$admin($req)) {
            return json($res, ['success' => false, 'message' => 'Administrator access required.'], 403);
        }
        $body = (array) $req->getParsedBody();
        $username = strtolower(trim((string) ($body['username'] ?? '')));
        $name = trim((string) ($body['name'] ?? ''));
        $mobile = trim((string) ($body['mobile'] ?? ''));
        $gate = trim((string) ($body['gate'] ?? ''));
        $shift = trim((string) ($body['shift'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        $status = in_array((string) ($body['status'] ?? 'Inactive'), ['Active', 'Inactive'], true)
            ? (string) ($body['status'] ?? 'Inactive') : '';

        if (!preg_match('/^[a-z0-9._-]{3,40}$/', $username)) {
            return json($res, ['success' => false, 'message' => 'Invalid username.'], 400);
        }
        if (!preg_match('/^\d{10}$/', $mobile)) {
            return json($res, ['success' => false, 'message' => 'Mobile number must be exactly 10 digits.'], 400);
        }
        if ($name === '' || $mobile === '' || $gate === '' || $shift === '' || $status === '') {
            return json($res, ['success' => false, 'message' => 'Name, mobile, gate, shift and status are required.'], 400);
        }
        if (strlen($password) < 8) {
            return json($res, ['success' => false, 'message' => 'Password must contain at least 8 characters.'], 400);
        }

        $pdo = $db->pdo;
        try {
            $pdo->beginTransaction();
            $pdo->query("SELECT id FROM users WHERE role = 'security' FOR UPDATE")->fetchAll();
            if ($db->has('users', ['username' => $username])) {
                $pdo->rollBack();
                return json($res, ['success' => false, 'message' => 'Username already exists.'], 409);
            }
            if ($status === 'Active') {
                $pdo->prepare("UPDATE users SET status = 'Inactive' WHERE role = 'security' AND status = 'Active'")->execute();
            }
            $db->insert('users', [
                'username' => $username,
                'name' => $name,
                'mobile' => $mobile,
                'gate' => $gate,
                'shift' => $shift,
                'password' => password_hash($password, PASSWORD_DEFAULT),
                'role' => 'security',
                'status' => $status,
            ]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            error_log($e->getMessage());
            return json($res, ['success' => false, 'message' => 'Unable to create security user.'], 500);
        }

        $created = $db->get('users', '*', ['id' => $db->id(), 'role' => 'security']);
        return json($res, ['success' => true, 'message' => 'Security user created successfully.', 'securityUser' => $record($created)], 201);
    });

    $group->put('/security-users/{id}', function (Request $req, Response $res, array $args) use ($db, $record, $admin): Response {
        if (!$admin($req)) {
            return json($res, ['success' => false, 'message' => 'Administrator access required.'], 403);
        }
        $id = filter_var($args['id'] ?? null, FILTER_VALIDATE_INT);
        $body = (array) $req->getParsedBody();
        $username = strtolower(trim((string) ($body['username'] ?? '')));
        $name = trim((string) ($body['name'] ?? ''));
        $mobile = trim((string) ($body['mobile'] ?? ''));
        $gate = trim((string) ($body['gate'] ?? ''));
        $shift = trim((string) ($body['shift'] ?? ''));
        $password = (string) ($body['password'] ?? '');

        if (!$id) return json($res, ['success' => false, 'message' => 'Invalid security user ID.'], 400);
        if (!preg_match('/^\d{10}$/', $mobile)) {
            return json($res, ['success' => false, 'message' => 'Mobile number must be exactly 10 digits.'], 400);
        }
        if (!preg_match('/^[a-z0-9._-]{3,40}$/', $username) || $name === '' || $mobile === '' || $gate === '' || $shift === '') {
            return json($res, ['success' => false, 'message' => 'Please provide valid security user details.'], 400);
        }
        if ($password !== '' && strlen($password) < 8) {
            return json($res, ['success' => false, 'message' => 'Password must contain at least 8 characters.'], 400);
        }

        $pdo = $db->pdo;
        try {
            $pdo->beginTransaction();
            $pdo->prepare("SELECT id FROM users WHERE id = :id AND role = 'security' FOR UPDATE")->execute(['id' => $id]);
            $existing = $db->get('users', '*', ['id' => $id, 'role' => 'security']);
            if (!$existing) {
                $pdo->rollBack();
                return json($res, ['success' => false, 'message' => 'Security user not found.'], 404);
            }
            $owner = $db->get('users', 'id', ['username' => $username]);
            if ($owner !== null && (int) $owner !== (int) $id) {
                $pdo->rollBack();
                return json($res, ['success' => false, 'message' => 'Username already exists.'], 409);
            }
            $updates = ['username' => $username, 'name' => $name, 'mobile' => $mobile, 'gate' => $gate, 'shift' => $shift];
            if ($password !== '') $updates['password'] = password_hash($password, PASSWORD_DEFAULT);
            $db->update('users', $updates, ['id' => $id]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            error_log($e->getMessage());
            return json($res, ['success' => false, 'message' => 'Unable to update security user.'], 500);
        }

        $updated = $db->get('users', '*', ['id' => $id, 'role' => 'security']);
        return json($res, ['success' => true, 'message' => 'Security user updated successfully.', 'securityUser' => $record($updated)]);
    });

    $group->patch('/security-users/{id}/status', function (Request $req, Response $res, array $args) use ($db, $record, $admin): Response {
        if (!$admin($req)) {
            return json($res, ['success' => false, 'message' => 'Administrator access required.'], 403);
        }
        $id = filter_var($args['id'] ?? null, FILTER_VALIDATE_INT);
        $body = (array) $req->getParsedBody();
        $status = trim((string) ($body['status'] ?? ''));
        if (!$id || !in_array($status, ['Active', 'Inactive'], true)) {
            return json($res, ['success' => false, 'message' => 'Invalid ID or status.'], 400);
        }

        $pdo = $db->pdo;
        try {
            $pdo->beginTransaction();
            $pdo->query("SELECT id FROM users WHERE role = 'security' FOR UPDATE")->fetchAll();
            $existing = $db->get('users', '*', ['id' => $id, 'role' => 'security']);
            if (!$existing) {
                $pdo->rollBack();
                return json($res, ['success' => false, 'message' => 'Security user not found.'], 404);
            }
            if ($status === 'Active') {
                $pdo->prepare("UPDATE users SET status = 'Inactive' WHERE role = 'security' AND id <> :id")->execute(['id' => $id]);
            }
            $db->update('users', ['status' => $status], ['id' => $id]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            error_log($e->getMessage());
            return json($res, ['success' => false, 'message' => 'Unable to update status.'], 500);
        }

        $rows = $db->select('users', '*', ['role' => 'security', 'ORDER' => ['id' => 'DESC']]);
        return json($res, ['success' => true, 'message' => 'Security user status updated.', 'securityUsers' => array_map($record, is_array($rows) ? $rows : [])]);
    });
};
