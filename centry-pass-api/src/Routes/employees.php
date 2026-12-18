<?php

declare(strict_types=1);

use Medoo\Medoo;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Routing\RouteCollectorProxy;

return function (RouteCollectorProxy $group, Medoo $db): void {
    $group->get('/employees', function (Request $req, Response $res) use ($db): Response {
        $rows = $db->select(
            'employees',
            ['employee_id', 'initials', 'name', 'email', 'role', 'status'],
            ['ORDER' => ['name' => 'ASC']]
        );

        return json($res, [
            'success'   => true,
            'employees' => array_map('employeeRecord', is_array($rows) ? $rows : []),
        ]);
    });

    $group->post('/employees', function (Request $req, Response $res) use ($db): Response {
        $body = (array) $req->getParsedBody();
        $employeeId = strtoupper(trim((string) ($body['employeeId'] ?? '')));
        $name = trim((string) ($body['name'] ?? ''));
        $email = trim((string) ($body['email'] ?? ''));
        $role = 'Staff';
        $pin = trim((string) ($body['pin'] ?? ''));

        if ($employeeId === '' || strlen($employeeId) > 30 || $name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return json($res, [
                'success' => false,
                'message' => 'Employee ID, full name, and a valid email are required.',
            ], 400);
        }
        if (!preg_match('/^\d{4}$/', $pin)) {
            return json($res, ['success' => false, 'message' => 'Host verification PIN must be exactly 4 digits.'], 400);
        }
        if ($db->has('employees', ['employee_id' => $employeeId])) {
            return json($res, ['success' => false, 'message' => 'Employee ID already exists.'], 409);
        }

        $initials = implode('', array_map(
            fn($word) => strtoupper($word[0] ?? ''),
            array_slice(preg_split('/\s+/', $name) ?: [], 0, 2)
        )) ?: 'ST';

        $db->insert('employees', [
            'employee_id' => $employeeId,
            'initials'    => $initials,
            'name'        => $name,
            'email'       => $email,
            'role'        => $role,
            'pin'         => password_hash($pin, PASSWORD_DEFAULT),
            'status'      => 'Active',
        ]);

        $created = $db->get('employees', '*', ['employee_id' => $employeeId]);
        if (!is_array($created) || !$created) {
            return json($res, ['success' => false, 'message' => 'Employee was created but could not be loaded.'], 500);
        }

        return json($res, ['success' => true, 'employee' => employeeRecord($created)], 201);
    });

    $group->patch('/employees/{employeeId}', function (Request $req, Response $res, array $args) use ($db): Response {
        $employeeId = strtoupper(trim((string) ($args['employeeId'] ?? '')));
        $body = (array) $req->getParsedBody();
        $newEmployeeId = strtoupper(trim((string) ($body['employeeId'] ?? '')));
        $name = trim((string) ($body['name'] ?? ''));
        $email = trim((string) ($body['email'] ?? ''));
        $role = trim((string) ($body['role'] ?? '')) ?: 'Staff';
        $pin = trim((string) ($body['pin'] ?? ''));

        if ($employeeId === '' || $newEmployeeId === '' || strlen($newEmployeeId) > 30 || $name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return json($res, [
                'success' => false,
                'message' => 'Employee ID, full name, and a valid email are required.',
            ], 400);
        }
        if (!$db->has('employees', ['employee_id' => $employeeId])) {
            return json($res, ['success' => false, 'message' => 'Employee not found.'], 404);
        }

        $existingWithNewId = $db->get('employees', 'employee_id', ['employee_id' => $newEmployeeId]);
        if ($existingWithNewId !== null && strtoupper((string) $existingWithNewId) !== $employeeId) {
            return json($res, ['success' => false, 'message' => 'Employee ID already exists.'], 409);
        }
        if ($pin !== '' && !preg_match('/^\d{4}$/', $pin)) {
            return json($res, ['success' => false, 'message' => 'Host verification PIN must be exactly 4 digits.'], 400);
        }

        $updates = [
            'employee_id' => $newEmployeeId,
            'name'        => $name,
            'email'       => $email,
            'role'        => $role,
            'initials'    => implode('', array_map(
                fn($word) => strtoupper($word[0] ?? ''),
                array_slice(preg_split('/\s+/', $name) ?: [], 0, 2)
            )) ?: 'ST',
        ];
        if ($pin !== '') {
            $updates['pin'] = password_hash($pin, PASSWORD_DEFAULT);
        }

        $db->update('employees', $updates, ['employee_id' => $employeeId]);
        $updated = $db->get('employees', '*', ['employee_id' => $newEmployeeId]);
        if (!is_array($updated) || !$updated) {
            return json($res, ['success' => false, 'message' => 'Employee was updated but could not be loaded.'], 500);
        }

        return json($res, ['success' => true, 'employee' => employeeRecord($updated)]);
    });

    $group->patch('/employees/{employeeId}/status', function (Request $req, Response $res, array $args) use ($db): Response {
        $employeeId = strtoupper(trim((string) ($args['employeeId'] ?? '')));
        $body = (array) $req->getParsedBody();
        $status = trim((string) ($body['status'] ?? ''));

        if (!in_array($status, ['Active', 'On Leave'], true)) {
            return json($res, ['success' => false, 'message' => 'Status must be Active or On Leave.'], 400);
        }
        if (!$db->has('employees', ['employee_id' => $employeeId])) {
            return json($res, ['success' => false, 'message' => 'Employee not found.'], 404);
        }

        $db->update('employees', ['status' => $status], ['employee_id' => $employeeId]);
        $updated = $db->get('employees', '*', ['employee_id' => $employeeId]);
        if (!is_array($updated) || !$updated) {
            return json($res, ['success' => false, 'message' => 'Employee status was updated but could not be loaded.'], 500);
        }

        return json($res, ['success' => true, 'employee' => employeeRecord($updated)]);
    });
};