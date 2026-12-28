-- PlantSwap Neon PostgreSQL schema (structured)
--
-- Fresh install: run this file in the Neon SQL editor.
-- Existing database that still has the old `data JSONB` tables: run
-- migrations/001_structured_schema.sql instead (then 002 once verified).
--
-- Conventions
--   * `id` (UUID) is the row reference used by the REST functions (/read/:id, /update/:id ...)
--   * the wallet address, lowercase, is the user identity: users.user_id.
--     Every table with an owner references it with a foreign key.
--   * `extra` JSONB keeps any payload field that has no column yet (see functions/db/tables.js)

-- Users -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        TEXT UNIQUE,            -- wallet address (lowercase); NULL for dashboard-only accounts
  username       TEXT,
  email          TEXT,
  telephone      TEXT,
  user_type      TEXT,
  password       TEXT,
  has_registered BOOLEAN,
  profile        JSONB,                  -- on-chain profile snapshot (nested, so stays JSON)
  extra          JSONB NOT NULL DEFAULT '{}',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_username ON users (username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users (lower(email));
CREATE INDEX IF NOT EXISTS idx_users_telephone ON users (telephone);

-- Users Types -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS users_types (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_type_id         TEXT,
  name                 TEXT,
  code                 TEXT,
  internal_description TEXT,
  public_description   TEXT,
  extra                JSONB NOT NULL DEFAULT '{}',
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_types_code ON users_types (code);
CREATE INDEX IF NOT EXISTS idx_users_types_user_type_id ON users_types (user_type_id);

-- Users Setting (one row per user) --------------------------------------
CREATE TABLE IF NOT EXISTS users_setting (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    TEXT UNIQUE REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  extra      JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Users Access ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS users_access (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_access_id  TEXT,
  access_type     TEXT,
  user_id         TEXT REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  user_type_code  TEXT,
  page_short_name TEXT,
  pages_action_id TEXT,
  extra           JSONB NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_access_user_id ON users_access (user_id);
CREATE INDEX IF NOT EXISTS idx_users_access_user_type_code ON users_access (user_type_code);

-- Usernames (one row per user, name unique case-insensitively) ----------
CREATE TABLE IF NOT EXISTS usernames (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    TEXT UNIQUE REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  username   TEXT,
  extra      JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS usernames_username_key ON usernames (lower(username)) WHERE username IS NOT NULL;

-- Pages -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id     TEXT,
  name        TEXT,
  short_name  TEXT,
  description TEXT,
  extra       JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pages_page_id ON pages (page_id);
CREATE INDEX IF NOT EXISTS idx_pages_short_name ON pages (short_name);

-- Pages Access ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS pages_access (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id    TEXT,
  extra      JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pages_access_page_id ON pages_access (page_id);

-- Collectibles Farms ----------------------------------------------------
CREATE TABLE IF NOT EXISTS collectibles_farms (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cf_id      INTEGER,
  extra      JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_collectibles_farms_cf_id ON collectibles_farms (cf_id);

-- Collectibles Farms Bags (NFTs a wallet has put in a farm) -------------
CREATE TABLE IF NOT EXISTS collectibles_farms_bags (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cf_id         INTEGER,
  user_id       TEXT REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  token_id      INTEGER,
  variation_id  INTEGER,
  is_approving  BOOLEAN,
  is_approved   BOOLEAN,
  is_staked     BOOLEAN,
  approve_date  TIMESTAMPTZ,
  staked_date   TIMESTAMPTZ,
  unstaked_date TIMESTAMPTZ,
  extra         JSONB NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_collectibles_farms_bags_cf_id ON collectibles_farms_bags (cf_id);
CREATE INDEX IF NOT EXISTS idx_collectibles_farms_bags_token_id ON collectibles_farms_bags (token_id);
CREATE INDEX IF NOT EXISTS idx_collectibles_farms_bags_user_id ON collectibles_farms_bags (user_id);

-- Collectibles Farms Logs (per-wallet farm activity) --------------------
CREATE TABLE IF NOT EXISTS collectibles_farms_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cf_id         INTEGER,
  user_id       TEXT REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  token_id      INTEGER,
  variation_id  INTEGER,
  is_approving  BOOLEAN,
  is_approved   BOOLEAN,
  is_staked     BOOLEAN,
  approve_date  TIMESTAMPTZ,
  staked_date   TIMESTAMPTZ,
  unstaked_date TIMESTAMPTZ,
  extra         JSONB NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_collectibles_farms_logs_cf_id_user_id ON collectibles_farms_logs (cf_id, user_id);
CREATE INDEX IF NOT EXISTS idx_collectibles_farms_logs_user_id ON collectibles_farms_logs (user_id);

-- Unchained Datas (latest off-chain values, e.g. PLANT price) -----------
CREATE TABLE IF NOT EXISTS unchained_datas (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data_type  TEXT,
  value      TEXT,
  extra      JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_unchained_datas_data_type ON unchained_datas (data_type);

-- Unchained Log Datas (history of the values above) ---------------------
CREATE TABLE IF NOT EXISTS unchained_log_datas (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data_id    TEXT,
  data_type  TEXT,
  value      TEXT,
  user_id    TEXT,                       -- not always a wallet (e.g. 'test'), so no FK
  extra      JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_unchained_log_datas_data_type_created ON unchained_log_datas (data_type, created_at DESC);

-- Visitors (one row per wallet; created_at = first visit) ---------------
CREATE TABLE IF NOT EXISTS visitors (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    TEXT UNIQUE REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  extra      JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- On-chain transactions sent from the app (one row per hash; user_id = sender wallet) --
CREATE TABLE IF NOT EXISTS transactions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_hash          TEXT NOT NULL UNIQUE,
  user_id          TEXT REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  chain_id         INTEGER,
  contract_address TEXT,
  contract_name    TEXT,
  action           TEXT,
  params           JSONB,
  summary          TEXT,
  status           TEXT,
  block_number     INTEGER,
  extra            JSONB NOT NULL DEFAULT '{}',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id_created ON transactions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_action ON transactions (action);

-- Transactions per user, kept on the users row by a trigger (see migrations/004) --
ALTER TABLE users ADD COLUMN IF NOT EXISTS transactions_count INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION bump_user_transactions_count() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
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

-- Events (one row per log of a transaction) and per-user event counters (migrations 005, 006) --
-- Migration 005: one row per contract event (log emitted by a transaction).
--
-- The app writes each event of a finished transaction (see src/state/transactions/logTransaction.ts).
-- Arguments are kept as JSON by name, so new event types need no new columns.
-- Run after 003 (events reference transactions). Safe to re-run.


CREATE TABLE IF NOT EXISTS events (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_hash          TEXT NOT NULL REFERENCES transactions (tx_hash) ON UPDATE CASCADE ON DELETE CASCADE,
  log_index        INTEGER NOT NULL,
  contract_address TEXT,                 -- lowercase; NULL when the contract is not known
  contract_name    TEXT,                 -- e.g. 'masterGardener', 'plant'
  event_name       TEXT NOT NULL,        -- e.g. 'Deposit', 'Transfer', 'Purchased'
  args             JSONB NOT NULL DEFAULT '{}',
  block_number     INTEGER,
  extra            JSONB NOT NULL DEFAULT '{}',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tx_hash, log_index)
);
CREATE INDEX IF NOT EXISTS idx_events_event_name ON events (event_name);
CREATE INDEX IF NOT EXISTS idx_events_contract_address ON events (contract_address);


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

-- Burn events (one row per PLANT Transfer to the dead address; migration 007) ---
CREATE TABLE IF NOT EXISTS burn_events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_hash       TEXT NOT NULL,
  log_index     INTEGER NOT NULL,
  chain_id      INTEGER,
  token_address TEXT,                    -- lowercase: PLANT
  from_address  TEXT,                    -- lowercase: sender of the PLANT Transfer (the wallet, or the pair when a swap burns it)
  burner_address TEXT,                   -- lowercase: signer of the burn transaction
  amount        TEXT NOT NULL,           -- raw units (18 decimals for PLANT)
  block_number  INTEGER,
  burned_at     TIMESTAMPTZ,             -- block timestamp
  source        TEXT,                    -- 'split' (recorded from the app) or 'chain' (backfill)
  extra         JSONB NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tx_hash, log_index)
);
CREATE INDEX IF NOT EXISTS idx_burn_events_burned_at ON burn_events (burned_at DESC);

-- Keep the wallet's activity dates current as transactions, events and visits arrive.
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
