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
