-- Manual forward migration. It reconciles existing security accounts and
-- adds DB-level mutual exclusion for role='security' + status='Active'.

ALTER TABLE users
    ADD COLUMN active_security_marker VARCHAR(1)
    GENERATED ALWAYS AS (
        CASE WHEN role = 'security' AND status = 'Active' THEN 'Y' ELSE NULL END
    ) STORED;

UPDATE users SET status = 'Inactive' WHERE role = 'security';

SET @active_security_id = COALESCE(
    (SELECT id FROM users WHERE role = 'security' AND username = 'security2' ORDER BY id LIMIT 1),
    (SELECT id FROM users WHERE role = 'security' ORDER BY id LIMIT 1)
);

UPDATE users SET status = 'Active' WHERE id = @active_security_id;

ALTER TABLE users
    ADD UNIQUE INDEX uq_users_one_active_security (active_security_marker);
