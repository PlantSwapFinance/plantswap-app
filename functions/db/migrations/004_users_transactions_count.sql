-- Migration 004: count each user's transactions on the users row.
--
-- users.transactions_count is kept in sync by a trigger on transactions (insert, delete,
-- and moving a row to another wallet), so reading it is a plain column read.
-- Run after 003. Safe to re-run.

BEGIN;

ALTER TABLE users ADD COLUMN IF NOT EXISTS transactions_count INTEGER NOT NULL DEFAULT 0;

-- Backfill from the rows already there.
UPDATE users u SET transactions_count = c.n
FROM (SELECT user_id, count(*)::INTEGER AS n FROM transactions WHERE user_id IS NOT NULL GROUP BY user_id) c
WHERE u.user_id = c.user_id;

CREATE OR REPLACE FUNCTION bump_user_transactions_count() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  -- Updates that keep the same wallet do not change any count.
  IF TG_OP = 'UPDATE' AND OLD.user_id IS NOT DISTINCT FROM NEW.user_id THEN
    RETURN NULL;
  END IF;
  IF TG_OP <> 'INSERT' AND OLD.user_id IS NOT NULL THEN
    UPDATE users SET transactions_count = transactions_count - 1 WHERE user_id = OLD.user_id;
  END IF;
  IF TG_OP <> 'DELETE' AND NEW.user_id IS NOT NULL THEN
    UPDATE users SET transactions_count = transactions_count + 1 WHERE user_id = NEW.user_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS transactions_count_trg ON transactions;
CREATE TRIGGER transactions_count_trg
  AFTER INSERT OR DELETE OR UPDATE OF user_id ON transactions
  FOR EACH ROW EXECUTE FUNCTION bump_user_transactions_count();

COMMIT;
