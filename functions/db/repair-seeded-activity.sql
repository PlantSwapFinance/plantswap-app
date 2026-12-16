-- Use psql -v ON_ERROR_STOP=1 -v seeded_at='…+00' -f repair-seeded-activity.sql.
-- Add -v apply=true after checking the preview.
\if :{?apply}
\else
  \set apply false
\endif

BEGIN ISOLATION LEVEL REPEATABLE READ;
SET LOCAL lock_timeout = '5s';

-- The seed wrote all rows in one transaction. Its NOW() is the batch marker,
-- and created_at already holds the explorer's block time for each chain row.
CREATE TEMP TABLE seeded_transactions ON COMMIT DROP AS
SELECT id, user_id
FROM transactions
WHERE updated_at = :'seeded_at'::timestamptz AND created_at < updated_at;

CREATE TEMP TABLE seeded_events ON COMMIT DROP AS
SELECT e.id, COALESCE(e.user_id, t.user_id) AS user_id
FROM events e
JOIN transactions t USING (tx_hash)
WHERE e.updated_at = :'seeded_at'::timestamptz AND e.created_at < e.updated_at;

CREATE TEMP TABLE repaired_users ON COMMIT DROP AS
WITH wallets AS (
  SELECT user_id FROM seeded_transactions WHERE user_id IS NOT NULL
  UNION
  SELECT user_id FROM seeded_events WHERE user_id IS NOT NULL
), activity AS (
  SELECT t.user_id, t.created_at AS first_at, t.created_at AS last_at
  FROM transactions t
  JOIN wallets w USING (user_id)
  UNION ALL
  SELECT w.user_id, e.created_at, e.created_at
  FROM events e
  JOIN transactions t USING (tx_hash)
  JOIN wallets w ON w.user_id = COALESCE(e.user_id, t.user_id)
  UNION ALL
  SELECT v.user_id, v.created_at, GREATEST(v.created_at, v.updated_at)
  FROM visitors v
  JOIN wallets w USING (user_id)
), dates AS (
  SELECT user_id, min(first_at) AS first_at, max(last_at) AS last_at
  FROM activity
  GROUP BY user_id
)
SELECT u.id, LEAST(u.created_at, d.first_at) AS created_at, d.last_at AS updated_at
FROM users u
JOIN dates d USING (user_id)
WHERE (u.created_at, u.updated_at) IS DISTINCT FROM (LEAST(u.created_at, d.first_at), d.last_at);

SELECT (SELECT count(*) FROM seeded_transactions) AS transactions_to_repair,
       (SELECT count(*) FROM seeded_events) AS events_to_repair,
       (SELECT count(*) FROM repaired_users) AS users_to_repair;

\if :apply
  UPDATE transactions t SET updated_at = t.created_at
  FROM seeded_transactions s WHERE t.id = s.id;

  UPDATE events e SET updated_at = e.created_at
  FROM seeded_events s WHERE e.id = s.id;

  UPDATE users u SET created_at = r.created_at, updated_at = r.updated_at
  FROM repaired_users r WHERE u.id = r.id;

  COMMIT;
\else
  ROLLBACK;
\endif
