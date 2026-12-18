UPDATE visitors
SET status = 'Arrival Confirmed'
WHERE status = 'Inside';

UPDATE visitors
SET status = 'Checked Out'
WHERE status = 'Checked out';

UPDATE visitors
SET confirmedBy = REPLACE(confirmedBy, ' (Host PIN)', '')
WHERE confirmedBy LIKE '% (Host PIN)';
