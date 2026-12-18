-- Keep the wallet's activity dates current as transactions, events and visits arrive.
BEGIN;

CREATE OR REPLACE FUNCTION record_wallet_activity_dates() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  last_at TIMESTAMPTZ;
BEGIN
  -- For chain activity, created_at is the occurrence time. A visitor row's
  -- updated_at is refreshed on each recorded return visit.
  last_at := CASE WHEN TG_TABLE_NAME = 'visitors' THEN NEW.updated_at ELSE NEW.created_at END;

  UPDATE users
  SET created_at = LEAST(created_at, NEW.created_at),
      updated_at = GREATEST(updated_at, last_at)
  WHERE user_id = NEW.user_id
    AND (created_at > NEW.created_at OR updated_at < last_at);

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS transactions_activity_dates_trg ON transactions;
CREATE TRIGGER transactions_activity_dates_trg
  AFTER INSERT OR UPDATE OF created_at, user_id ON transactions
  FOR EACH ROW EXECUTE FUNCTION record_wallet_activity_dates();

DROP TRIGGER IF EXISTS events_activity_dates_trg ON events;
CREATE TRIGGER events_activity_dates_trg
  AFTER INSERT OR UPDATE OF created_at, user_id ON events
  FOR EACH ROW EXECUTE FUNCTION record_wallet_activity_dates();

DROP TRIGGER IF EXISTS visitors_activity_dates_trg ON visitors;
CREATE TRIGGER visitors_activity_dates_trg
  AFTER INSERT OR UPDATE OF updated_at ON visitors
  FOR EACH ROW EXECUTE FUNCTION record_wallet_activity_dates();

COMMIT;
