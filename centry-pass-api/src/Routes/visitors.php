<?php

declare(strict_types=1);

use Medoo\Medoo;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Routing\RouteCollectorProxy;

return function (RouteCollectorProxy $group, Medoo $db): void {
    $group->get('/visitors', function (Request $req, Response $res) use ($db): Response {
        $rows = $db->select('visitors', '*', ['ORDER' => ['id' => 'DESC']]);
        return json($res, ['success' => true, 'visitors' => is_array($rows) ? $rows : []]);
    });

    $group->post('/visitors', function (Request $req, Response $res) use ($db): Response {
        $b = (array) $req->getParsedBody();
        $name = trim((string) ($b['name'] ?? ''));
        $mobile = preg_replace('/\D/', '', (string) ($b['mobile'] ?? '')) ?? '';
        $host = trim((string) ($b['host'] ?? ''));

        if ($name === '' || strlen($mobile) !== 10 || $host === '') {
            return json($res, [
                'success' => false,
                'message' => 'Full name, 10-digit mobile number, and person to meet are required.',
            ], 400);
        }

        $today = date('d M Y');
        $existing = $db->get('visitors', '*', [
            'mobile' => $mobile,
            'host'   => $host,
            'date'   => $today,
            'status' => ['Awaiting', 'Checked In', 'Arrival Confirmed', 'Inside', 'Arrived'],
        ]);
        if (is_array($existing) && $existing) {
            return json($res, ['success' => true, 'duplicate' => true, 'visitor' => $existing]);
        }

        $seq = 24103 + (int) ($db->max('visitors', 'id') ?? 0);
        do {
            $ref = 'CP-' . $seq++;
        } while ($db->has('visitors', ['ref' => $ref]));

        $now = date('h:i A');
        $markArrived = (bool) ($b['markArrivedImmediately'] ?? true);
        $initials = implode('', array_map(
            fn($w) => strtoupper($w[0] ?? ''),
            array_slice(preg_split('/\s+/', $name) ?: [], 0, 2)
        )) ?: 'VP';

        $record = [
            'ref'          => $ref,
            'qrToken'      => strtoupper(bin2hex(random_bytes(8))),
            'initials'     => $initials,
            'name'         => $name,
            'mobile'       => $mobile,
            'email'        => trim((string) ($b['email'] ?? '')),
            'organization' => trim((string) ($b['organization'] ?? '')) ?: 'Independent Visitor',
            'host'         => $host,
            'purpose'      => trim((string) ($b['purpose'] ?? 'Parent Visit')),
            'duration'     => trim((string) ($b['duration'] ?? '')) ?: '2 Hours',
            'notes'        => trim((string) ($b['notes'] ?? '')),
            'date'         => $today,
            'reg'          => $now,
            'arrival'      => $markArrived ? $now : '',
            'checkout'     => '',
            'status'       => $markArrived ? 'Checked In' : 'Awaiting',
            'confirmedBy'  => '',
            'registeredBy' => trim((string) ($b['registeredBy'] ?? 'Self')) ?: 'Self',
        ];

        $db->insert('visitors', $record);
        return json($res, [
            'success' => true,
            'visitor' => $db->get('visitors', '*', ['ref' => $ref]) ?: $record,
        ], 201);
    });

    $group->get('/visitors/lookup', function (Request $req, Response $res) use ($db): Response {
        $q = $req->getQueryParams();
        $visitor = findVisitor($db, trim((string) ($q['token'] ?? '')), trim((string) ($q['ref'] ?? '')));
        if (!$visitor) {
            return json($res, ['success' => false, 'message' => 'Visitor pass not found.'], 404);
        }
        return json($res, ['success' => true, 'visitor' => $visitor]);
    });

    $group->post('/visitors/confirm-arrival', function (Request $req, Response $res) use ($db): Response {
        $b = (array) $req->getParsedBody();
        $pin = trim((string) ($b['pin'] ?? ''));
        $isAlt = (bool) ($b['isAlternateStaff'] ?? false);
        $empId = strtoupper(trim((string) ($b['employeeId'] ?? '')));

        if (!preg_match('/^\d{4}$/', $pin)) {
            return json($res, ['success' => false, 'message' => 'Please enter a valid 4-digit PIN.'], 400);
        }

        $visitor = findVisitor($db, trim((string) ($b['token'] ?? '')), trim((string) ($b['ref'] ?? '')));
        if (!$visitor) {
            return json($res, ['success' => false, 'message' => 'Visitor pass not found.'], 404);
        }

        if (in_array(($visitor['status'] ?? ''), ['Arrival Confirmed', 'Inside'], true) && !empty($visitor['confirmedBy'])) {
            return json($res, ['success' => true, 'visitor' => $visitor]);
        }
        if (($visitor['status'] ?? '') === 'Checked Out') {
            return json($res, ['success' => false, 'message' => 'This visitor has already checked out.'], 409);
        }

        if ($isAlt) {
            if ($empId === '') {
                return json($res, ['success' => false, 'message' => 'Please enter your Employee / Staff ID.'], 400);
            }
            $staff = $db->get('employees', '*', ['employee_id' => $empId]);
            if (!is_array($staff) || !$staff) {
                return json($res, ['success' => false, 'message' => 'Invalid Staff ID or PIN.'], 401);
            }
            if (($staff['status'] ?? 'Active') !== 'Active') {
                return json($res, ['success' => false, 'message' => 'This staff member is On Leave.'], 403);
            }
            if (!verifySecret($pin, (string) ($staff['pin'] ?? ''))) {
                return json($res, ['success' => false, 'message' => 'Invalid Staff ID or PIN.'], 401);
            }
            $confirmedBy = (string) $staff['name'];
        } else {
            $assignedHost = trim((string) ($visitor['host'] ?? ''));
            $host = $db->get('employees', '*', ['name' => $assignedHost]);
            if (!is_array($host) || !$host) {
                $employees = $db->select('employees', '*');
                foreach (is_array($employees) ? $employees : [] as $employee) {
                    if (strcasecmp(trim((string) ($employee['name'] ?? '')), $assignedHost) === 0) {
                        $host = $employee;
                        break;
                    }
                }
            }
            if (!is_array($host) || !$host) {
                return json($res, ['success' => false, 'message' => 'Host record not found. Use Verify with Staff ID.'], 404);
            }
            if (($host['status'] ?? 'Active') !== 'Active') {
                return json($res, ['success' => false, 'message' => 'Primary host is On Leave. Use an alternate Staff ID.'], 403);
            }
            if (!verifySecret($pin, (string) ($host['pin'] ?? ''))) {
                return json($res, ['success' => false, 'message' => 'Invalid Host PIN. Arrival not confirmed.'], 401);
            }
            $confirmedBy = (string) $host['name'];
        }

        $db->update('visitors', [
            'arrival'     => !empty($visitor['arrival']) ? $visitor['arrival'] : date('h:i A'),
            'status'      => 'Arrival Confirmed',
            'confirmedBy' => $confirmedBy,
        ], ['id' => $visitor['id']]);

        return json($res, ['success' => true, 'visitor' => $db->get('visitors', '*', ['id' => $visitor['id']])]);
    });

    $group->post('/visitors/{ref}/checkout', function (Request $req, Response $res, array $args) use ($db): Response {
        $ref = trim((string) ($args['ref'] ?? ''));
        $visitor = findVisitor($db, '', $ref);
        if (!$visitor) {
            return json($res, ['success' => false, 'message' => 'Visitor pass not found.'], 404);
        }

        if (($visitor['status'] ?? '') === 'Checked Out') {
            return json($res, ['success' => true, 'visitor' => $visitor]);
        }
        if (!in_array(($visitor['status'] ?? ''), ['Checked In', 'Arrival Confirmed', 'Inside'], true)) {
            return json($res, ['success' => false, 'message' => 'This visitor is not checked in.'], 409);
        }

        $now = date('h:i A');
        $db->update('visitors', [
            'arrival'  => !empty($visitor['arrival']) ? $visitor['arrival'] : $now,
            'checkout' => $now,
            'status'   => 'Checked Out',
        ], ['ref' => $ref]);

        return json($res, ['success' => true, 'visitor' => $db->get('visitors', '*', ['ref' => $ref])]);
    });
};