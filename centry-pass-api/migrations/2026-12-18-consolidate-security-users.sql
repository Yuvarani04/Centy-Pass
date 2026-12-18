-- Review and run manually. This forward migration does not drop security_users.
-- Preflight:
-- SELECT username, COUNT(*) FROM users GROUP BY username HAVING COUNT(*) > 1;
-- SELECT u.id, u.username, s.user_id FROM users u JOIN security_users s ON s.user_id = u.id;

ALTER TABLE users
    ADD COLUMN mobile VARCHAR(20) NULL AFTER name,
    ADD COLUMN gate VARCHAR(80) NOT NULL DEFAULT 'Main Gate' AFTER mobile,
    ADD COLUMN shift VARCHAR(40) NOT NULL DEFAULT '08:00 - 16:00' AFTER gate,
    ADD COLUMN created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP AFTER status,
    ADD COLUMN updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at;

UPDATE users u
JOIN security_users s ON s.user_id = u.id
SET u.gate = s.gate,
    u.shift = s.shift,
    u.created_at = s.created_at,
    u.updated_at = s.updated_at;

UPDATE users SET mobile = '' WHERE mobile IS NULL;

-- Run only after the username duplicate preflight returns zero rows.
ALTER TABLE users
    ADD UNIQUE INDEX uq_users_username (username);
