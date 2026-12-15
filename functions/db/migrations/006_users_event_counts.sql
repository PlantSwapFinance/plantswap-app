-- Migration 006: per-user event counters on the users row, kept by triggers.
--
--   events_count    every event of the user's transactions (events.user_id)
--   deposit_count   Deposit with amount > 0
--   harvest_count   Deposit with amount = 0 (a harvest is a 0 amount deposit)
--   withdraw_count  Withdraw and EmergencyWithdraw
--   buy_count       Purchased (fixed price sale)
--
-- events.user_id is the sender of the transaction. It is filled from transactions when the
-- event is inserted without one, and moved when the transaction's wallet changes.
-- Run after 005. Safe to re-run.

BEGIN;

ALTER TABLE events ADD COLUMN IF NOT EXISTS user_id TEXT REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_events_user_id ON events (user_id);

ALTER TABLE users ADD COLUMN IF NOT EXISTS events_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS deposit_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS harvest_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS withdraw_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS buy_count INTEGER NOT NULL DEFAULT 0;

-- Which counter an event feeds (NULL: only events_count).
CREATE OR REPLACE FUNCTION event_kind(name TEXT, args JSONB) RETURNS TEXT LANGUAGE SQL IMMUTABLE AS $$
  SELECT CASE
    WHEN name IN ('Withdraw', 'EmergencyWithdraw') THEN 'withdraw'
    WHEN name = 'Purchased' THEN 'buy'
    WHEN name = 'Deposit' AND args->>'amount' ~ '^[0-9]+$' THEN
      CASE WHEN (args->>'amount')::numeric = 0 THEN 'harvest' ELSE 'deposit' END
  END
$$;

CREATE OR REPLACE FUNCTION adjust_user_event_counts(u TEXT, delta INTEGER, kind TEXT) RETURNS VOID LANGUAGE SQL AS $$
  UPDATE users SET
    events_count = events_count + delta,
    deposit_count = deposit_count + CASE WHEN kind = 'deposit' THEN delta ELSE 0 END,
    harvest_count = harvest_count + CASE WHEN kind = 'harvest' THEN delta ELSE 0 END,
    withdraw_count = withdraw_count + CASE WHEN kind = 'withdraw' THEN delta ELSE 0 END,
    buy_count = buy_count + CASE WHEN kind = 'buy' THEN delta ELSE 0 END
  WHERE user_id = u
$$;

-- Fill the sender when an event is written without one (the seeds and the app both rely on it).
CREATE OR REPLACE FUNCTION events_fill_user() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.user_id IS NULL THEN
    SELECT t.user_id INTO NEW.user_id FROM transactions t WHERE t.tx_hash = NEW.tx_hash;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION events_user_counts() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') AND OLD.user_id IS NOT NULL THEN
    PERFORM adjust_user_event_counts(OLD.user_id, -1, event_kind(OLD.event_name, OLD.args));
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') AND NEW.user_id IS NOT NULL THEN
    PERFORM adjust_user_event_counts(NEW.user_id, 1, event_kind(NEW.event_name, NEW.args));
  END IF;
  RETURN NULL;
END;
$$;

-- When a transaction moves to another wallet, its events move with it.
CREATE OR REPLACE FUNCTION transactions_move_events() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    UPDATE events SET user_id = NEW.user_id WHERE tx_hash = NEW.tx_hash;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS events_fill_user_trg ON events;
CREATE TRIGGER events_fill_user_trg BEFORE INSERT ON events
  FOR EACH ROW EXECUTE FUNCTION events_fill_user();

DROP TRIGGER IF EXISTS events_user_counts_trg ON events;
CREATE TRIGGER events_user_counts_trg AFTER INSERT OR DELETE OR UPDATE OF user_id, event_name, args ON events
  FOR EACH ROW EXECUTE FUNCTION events_user_counts();

DROP TRIGGER IF EXISTS transactions_move_events_trg ON transactions;
CREATE TRIGGER transactions_move_events_trg AFTER UPDATE OF user_id ON transactions
  FOR EACH ROW EXECUTE FUNCTION transactions_move_events();

-- Backfill: existing events get their sender, and the counters follow through the triggers above.
UPDATE events e SET user_id = t.user_id
FROM transactions t
WHERE t.tx_hash = e.tx_hash AND e.user_id IS NULL AND t.user_id IS NOT NULL;

COMMIT;
