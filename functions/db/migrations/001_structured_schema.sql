-- Migration 001: replace the single `data JSONB` column with a real relational schema.
--
-- * every JSON field the app uses becomes a typed column
-- * unknown/extra JSON fields are preserved in `extra JSONB`
-- * wallet address (lowercase) is the user identity: `users.user_id` (unique),
--   referenced by FK from every table that has an owner
-- * the original JSON is kept in `legacy_data` until migration 002 drops it
-- * rows removed while de-duplicating are copied to `_migration_001_duplicates`
--
-- Run once, in the Neon SQL editor (or `psql "$DATABASE_URL" -f 001_structured_schema.sql`).
-- It runs in a single transaction: either everything is applied or nothing is.

BEGIN;

-- number of meaningful (non-empty) fields: used to keep the richest row when de-duplicating
CREATE FUNCTION pg_temp.richness(j JSONB) RETURNS INTEGER LANGUAGE SQL IMMUTABLE AS $$
  SELECT count(*)::INTEGER FROM jsonb_each(j) e WHERE e.value NOT IN ('""'::jsonb, 'null'::jsonb)
$$;

CREATE TABLE IF NOT EXISTS _migration_001_duplicates (
  source_table TEXT NOT NULL,
  row_data JSONB NOT NULL,
  removed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Old expression indexes on data->>'x' are replaced by real column indexes below.
DROP INDEX IF EXISTS idx_users_email, idx_users_userId, idx_users_username, idx_users_telephone,
  idx_users_types_users_type_id, idx_users_setting_user_id, idx_users_access_user_id,
  idx_users_access_user_type_code, idx_usernames_username, idx_usernames_user_id,
  idx_pages_page_id, idx_pages_access_page_id, idx_collectibles_farms_cfid,
  idx_collectibles_farms_bags_cfid, idx_collectibles_farms_bags_token_id, idx_collectibles_farms_bags_address,
  idx_collectibles_farms_logs_cfid, idx_collectibles_farms_logs_address, idx_collectibles_farms_logs_cfid_address,
  idx_unchained_datas_data_type, idx_unchained_log_datas_data_type, idx_visitors_address;

-- ---------------------------------------------------------------------------
-- 1. Add typed columns and backfill them from the JSON (generated per table)
-- ---------------------------------------------------------------------------

-- users
ALTER TABLE users RENAME COLUMN data TO legacy_data;
ALTER TABLE users ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE users ADD COLUMN user_id TEXT;
ALTER TABLE users ADD COLUMN username TEXT;
ALTER TABLE users ADD COLUMN email TEXT;
ALTER TABLE users ADD COLUMN telephone TEXT;
ALTER TABLE users ADD COLUMN user_type TEXT;
ALTER TABLE users ADD COLUMN password TEXT;
ALTER TABLE users ADD COLUMN has_registered BOOLEAN;
ALTER TABLE users ADD COLUMN profile JSONB;
ALTER TABLE users ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE users SET
  user_id = NULLIF(lower(legacy_data->>'userId'), ''),
  username = NULLIF(legacy_data->>'username', ''),
  email = NULLIF(legacy_data->>'email', ''),
  telephone = NULLIF(legacy_data->>'telephone', ''),
  user_type = NULLIF(legacy_data->>'userType', ''),
  password = NULLIF(legacy_data->>'password', ''),
  has_registered = CASE legacy_data->>'hasRegistered' WHEN 'true' THEN TRUE WHEN 'false' THEN FALSE END,
  profile = legacy_data->'profile',
  extra = legacy_data - ARRAY['userId', 'username', 'email', 'telephone', 'userType', 'password', 'hasRegistered', 'profile'];

-- users_types
ALTER TABLE users_types RENAME COLUMN data TO legacy_data;
ALTER TABLE users_types ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE users_types ADD COLUMN user_type_id TEXT;
ALTER TABLE users_types ADD COLUMN name TEXT;
ALTER TABLE users_types ADD COLUMN code TEXT;
ALTER TABLE users_types ADD COLUMN internal_description TEXT;
ALTER TABLE users_types ADD COLUMN public_description TEXT;
ALTER TABLE users_types ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE users_types SET
  user_type_id = NULLIF(legacy_data->>'userTypeId', ''),
  name = NULLIF(legacy_data->>'userTypeName', ''),
  code = NULLIF(legacy_data->>'userTypeCode', ''),
  internal_description = NULLIF(legacy_data->>'userTypeInternalDescription', ''),
  public_description = NULLIF(legacy_data->>'userTypePublicDescription', ''),
  extra = legacy_data - ARRAY['userTypeId', 'userTypeName', 'userTypeCode', 'userTypeInternalDescription', 'userTypePublicDescription'];

-- users_setting
ALTER TABLE users_setting RENAME COLUMN data TO legacy_data;
ALTER TABLE users_setting ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE users_setting ADD COLUMN user_id TEXT;
ALTER TABLE users_setting ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE users_setting SET
  user_id = NULLIF(lower(legacy_data->>'userId'), ''),
  extra = legacy_data - ARRAY['userId'];

-- users_access
ALTER TABLE users_access RENAME COLUMN data TO legacy_data;
ALTER TABLE users_access ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE users_access ADD COLUMN user_access_id TEXT;
ALTER TABLE users_access ADD COLUMN access_type TEXT;
ALTER TABLE users_access ADD COLUMN user_id TEXT;
ALTER TABLE users_access ADD COLUMN user_type_code TEXT;
ALTER TABLE users_access ADD COLUMN page_short_name TEXT;
ALTER TABLE users_access ADD COLUMN pages_action_id TEXT;
ALTER TABLE users_access ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE users_access SET
  user_access_id = NULLIF(legacy_data->>'userAccessId', ''),
  access_type = NULLIF(legacy_data->>'userAccessType', ''),
  user_id = NULLIF(lower(legacy_data->>'userId'), ''),
  user_type_code = NULLIF(legacy_data->>'userTypeCode', ''),
  page_short_name = NULLIF(legacy_data->>'userAccessPageShortName', ''),
  pages_action_id = NULLIF(legacy_data->>'userAccessPagesActionId', ''),
  extra = legacy_data - ARRAY['userAccessId', 'userAccessType', 'userId', 'userTypeCode', 'userAccessPageShortName', 'userAccessPagesActionId'];

-- usernames
ALTER TABLE usernames RENAME COLUMN data TO legacy_data;
ALTER TABLE usernames ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE usernames ADD COLUMN user_id TEXT;
ALTER TABLE usernames ADD COLUMN username TEXT;
ALTER TABLE usernames ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE usernames SET
  user_id = NULLIF(lower(legacy_data->>'userId'), ''),
  username = NULLIF(legacy_data->>'username', ''),
  extra = legacy_data - ARRAY['userId', 'username'];

-- pages
ALTER TABLE pages RENAME COLUMN data TO legacy_data;
ALTER TABLE pages ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE pages ADD COLUMN page_id TEXT;
ALTER TABLE pages ADD COLUMN name TEXT;
ALTER TABLE pages ADD COLUMN short_name TEXT;
ALTER TABLE pages ADD COLUMN description TEXT;
ALTER TABLE pages ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE pages SET
  page_id = NULLIF(legacy_data->>'pageId', ''),
  name = NULLIF(legacy_data->>'pageName', ''),
  short_name = NULLIF(legacy_data->>'pageShortName', ''),
  description = NULLIF(legacy_data->>'pageDescription', ''),
  extra = legacy_data - ARRAY['pageId', 'pageName', 'pageShortName', 'pageDescription'];

-- pages_access
ALTER TABLE pages_access RENAME COLUMN data TO legacy_data;
ALTER TABLE pages_access ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE pages_access ADD COLUMN page_id TEXT;
ALTER TABLE pages_access ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE pages_access SET
  page_id = NULLIF(legacy_data->>'pageId', ''),
  extra = legacy_data - ARRAY['pageId'];

-- collectibles_farms
ALTER TABLE collectibles_farms RENAME COLUMN data TO legacy_data;
ALTER TABLE collectibles_farms ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE collectibles_farms ADD COLUMN cf_id INTEGER;
ALTER TABLE collectibles_farms ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE collectibles_farms SET
  cf_id = CASE WHEN legacy_data->>'cfId' ~ '^-?[0-9]+$' THEN (legacy_data->>'cfId')::INTEGER END,
  extra = legacy_data - ARRAY['cfId'];

-- collectibles_farms_bags
ALTER TABLE collectibles_farms_bags RENAME COLUMN data TO legacy_data;
ALTER TABLE collectibles_farms_bags ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE collectibles_farms_bags ADD COLUMN cf_id INTEGER;
ALTER TABLE collectibles_farms_bags ADD COLUMN user_id TEXT;
ALTER TABLE collectibles_farms_bags ADD COLUMN token_id INTEGER;
ALTER TABLE collectibles_farms_bags ADD COLUMN variation_id INTEGER;
ALTER TABLE collectibles_farms_bags ADD COLUMN is_approving BOOLEAN;
ALTER TABLE collectibles_farms_bags ADD COLUMN is_approved BOOLEAN;
ALTER TABLE collectibles_farms_bags ADD COLUMN is_staked BOOLEAN;
ALTER TABLE collectibles_farms_bags ADD COLUMN approve_date TIMESTAMPTZ;
ALTER TABLE collectibles_farms_bags ADD COLUMN staked_date TIMESTAMPTZ;
ALTER TABLE collectibles_farms_bags ADD COLUMN unstaked_date TIMESTAMPTZ;
ALTER TABLE collectibles_farms_bags ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE collectibles_farms_bags SET
  cf_id = CASE WHEN legacy_data->>'cfId' ~ '^-?[0-9]+$' THEN (legacy_data->>'cfId')::INTEGER END,
  user_id = NULLIF(lower(legacy_data->>'address'), ''),
  token_id = CASE WHEN legacy_data->>'tokenId' ~ '^-?[0-9]+$' THEN (legacy_data->>'tokenId')::INTEGER END,
  variation_id = CASE WHEN legacy_data->>'variationId' ~ '^-?[0-9]+$' THEN (legacy_data->>'variationId')::INTEGER END,
  is_approving = CASE legacy_data->>'isApproving' WHEN 'true' THEN TRUE WHEN 'false' THEN FALSE END,
  is_approved = CASE legacy_data->>'isApproved' WHEN 'true' THEN TRUE WHEN 'false' THEN FALSE END,
  is_staked = CASE legacy_data->>'isStaked' WHEN 'true' THEN TRUE WHEN 'false' THEN FALSE END,
  approve_date = CASE WHEN legacy_data->>'approveDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN (legacy_data->>'approveDate')::TIMESTAMPTZ END,
  staked_date = CASE WHEN legacy_data->>'stakedDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN (legacy_data->>'stakedDate')::TIMESTAMPTZ END,
  unstaked_date = CASE WHEN legacy_data->>'unstakedDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN (legacy_data->>'unstakedDate')::TIMESTAMPTZ END,
  extra = legacy_data - ARRAY['cfId', 'address', 'tokenId', 'variationId', 'isApproving', 'isApproved', 'isStaked', 'approveDate', 'stakedDate', 'unstakedDate'];

-- collectibles_farms_logs
ALTER TABLE collectibles_farms_logs RENAME COLUMN data TO legacy_data;
ALTER TABLE collectibles_farms_logs ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE collectibles_farms_logs ADD COLUMN cf_id INTEGER;
ALTER TABLE collectibles_farms_logs ADD COLUMN user_id TEXT;
ALTER TABLE collectibles_farms_logs ADD COLUMN token_id INTEGER;
ALTER TABLE collectibles_farms_logs ADD COLUMN variation_id INTEGER;
ALTER TABLE collectibles_farms_logs ADD COLUMN is_approving BOOLEAN;
ALTER TABLE collectibles_farms_logs ADD COLUMN is_approved BOOLEAN;
ALTER TABLE collectibles_farms_logs ADD COLUMN is_staked BOOLEAN;
ALTER TABLE collectibles_farms_logs ADD COLUMN approve_date TIMESTAMPTZ;
ALTER TABLE collectibles_farms_logs ADD COLUMN staked_date TIMESTAMPTZ;
ALTER TABLE collectibles_farms_logs ADD COLUMN unstaked_date TIMESTAMPTZ;
ALTER TABLE collectibles_farms_logs ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE collectibles_farms_logs SET
  cf_id = CASE WHEN legacy_data->>'cfId' ~ '^-?[0-9]+$' THEN (legacy_data->>'cfId')::INTEGER END,
  user_id = NULLIF(lower(legacy_data->>'address'), ''),
  token_id = CASE WHEN legacy_data->>'tokenId' ~ '^-?[0-9]+$' THEN (legacy_data->>'tokenId')::INTEGER END,
  variation_id = CASE WHEN legacy_data->>'variationId' ~ '^-?[0-9]+$' THEN (legacy_data->>'variationId')::INTEGER END,
  is_approving = CASE legacy_data->>'isApproving' WHEN 'true' THEN TRUE WHEN 'false' THEN FALSE END,
  is_approved = CASE legacy_data->>'isApproved' WHEN 'true' THEN TRUE WHEN 'false' THEN FALSE END,
  is_staked = CASE legacy_data->>'isStaked' WHEN 'true' THEN TRUE WHEN 'false' THEN FALSE END,
  approve_date = CASE WHEN legacy_data->>'approveDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN (legacy_data->>'approveDate')::TIMESTAMPTZ END,
  staked_date = CASE WHEN legacy_data->>'stakedDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN (legacy_data->>'stakedDate')::TIMESTAMPTZ END,
  unstaked_date = CASE WHEN legacy_data->>'unstakedDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN (legacy_data->>'unstakedDate')::TIMESTAMPTZ END,
  extra = legacy_data - ARRAY['cfId', 'address', 'tokenId', 'variationId', 'isApproving', 'isApproved', 'isStaked', 'approveDate', 'stakedDate', 'unstakedDate'];

-- unchained_datas
ALTER TABLE unchained_datas RENAME COLUMN data TO legacy_data;
ALTER TABLE unchained_datas ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE unchained_datas ADD COLUMN data_type TEXT;
ALTER TABLE unchained_datas ADD COLUMN value TEXT;
ALTER TABLE unchained_datas ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE unchained_datas SET
  data_type = NULLIF(legacy_data->>'dataType', ''),
  value = NULLIF(legacy_data->>'value', ''),
  extra = legacy_data - ARRAY['dataType', 'value', 'dateAdded', 'dateUpdated'];
UPDATE unchained_datas SET created_at = (legacy_data->>'dateAdded')::TIMESTAMPTZ
  WHERE legacy_data->>'dateAdded' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}';
UPDATE unchained_datas SET updated_at = (legacy_data->>'dateUpdated')::TIMESTAMPTZ
  WHERE legacy_data->>'dateUpdated' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}';

-- unchained_log_datas
ALTER TABLE unchained_log_datas RENAME COLUMN data TO legacy_data;
ALTER TABLE unchained_log_datas ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE unchained_log_datas ADD COLUMN data_id TEXT;
ALTER TABLE unchained_log_datas ADD COLUMN data_type TEXT;
ALTER TABLE unchained_log_datas ADD COLUMN value TEXT;
ALTER TABLE unchained_log_datas ADD COLUMN user_id TEXT;
ALTER TABLE unchained_log_datas ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE unchained_log_datas SET
  data_id = NULLIF(legacy_data->>'dataId', ''),
  data_type = NULLIF(legacy_data->>'dataType', ''),
  value = NULLIF(legacy_data->>'value', ''),
  user_id = NULLIF(legacy_data->>'userId', ''),
  extra = legacy_data - ARRAY['dataId', 'dataType', 'value', 'userId', 'dateAdded', 'dateUpdated'];
UPDATE unchained_log_datas SET created_at = (legacy_data->>'dateAdded')::TIMESTAMPTZ
  WHERE legacy_data->>'dateAdded' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}';
UPDATE unchained_log_datas SET updated_at = (legacy_data->>'dateUpdated')::TIMESTAMPTZ
  WHERE legacy_data->>'dateUpdated' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}';

-- visitors
ALTER TABLE visitors RENAME COLUMN data TO legacy_data;
ALTER TABLE visitors ALTER COLUMN legacy_data DROP NOT NULL;
ALTER TABLE visitors ADD COLUMN user_id TEXT;
ALTER TABLE visitors ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';
UPDATE visitors SET
  user_id = NULLIF(lower(legacy_data->>'address'), ''),
  extra = legacy_data - ARRAY['address', 'dateAdded'];
UPDATE visitors SET created_at = (legacy_data->>'dateAdded')::TIMESTAMPTZ
  WHERE legacy_data->>'dateAdded' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}';


-- ---------------------------------------------------------------------------
-- 2. Users: one row per wallet
-- ---------------------------------------------------------------------------

WITH d AS (
  DELETE FROM users WHERE id IN (
    SELECT id FROM (
      SELECT id, row_number() OVER (PARTITION BY user_id ORDER BY pg_temp.richness(legacy_data) DESC, created_at, id) AS rn
      FROM users WHERE user_id IS NOT NULL
    ) s WHERE rn > 1
  ) RETURNING *
)
INSERT INTO _migration_001_duplicates (source_table, row_data) SELECT 'users', to_jsonb(d) FROM d;

ALTER TABLE users ADD CONSTRAINT users_user_id_key UNIQUE (user_id);

-- every wallet referenced elsewhere gets a users row so the foreign keys hold
INSERT INTO users (user_id)
SELECT DISTINCT user_id FROM (
  SELECT user_id FROM usernames UNION ALL
  SELECT user_id FROM users_setting UNION ALL
  SELECT user_id FROM users_access UNION ALL
  SELECT user_id FROM visitors UNION ALL
  SELECT user_id FROM collectibles_farms_bags UNION ALL
  SELECT user_id FROM collectibles_farms_logs
) w WHERE user_id IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 3. One row per wallet in the 1:1 tables
-- ---------------------------------------------------------------------------

WITH d AS (
  DELETE FROM usernames WHERE id IN (
    SELECT id FROM (
      SELECT id, row_number() OVER (PARTITION BY user_id ORDER BY (username IS NULL), pg_temp.richness(legacy_data) DESC, created_at, id) AS rn
      FROM usernames WHERE user_id IS NOT NULL
    ) s WHERE rn > 1
  ) RETURNING *
)
INSERT INTO _migration_001_duplicates (source_table, row_data) SELECT 'usernames', to_jsonb(d) FROM d;

WITH d AS (
  DELETE FROM users_setting WHERE id IN (
    SELECT id FROM (
      SELECT id, row_number() OVER (PARTITION BY user_id ORDER BY pg_temp.richness(legacy_data) DESC, created_at, id) AS rn
      FROM users_setting WHERE user_id IS NOT NULL
    ) s WHERE rn > 1
  ) RETURNING *
)
INSERT INTO _migration_001_duplicates (source_table, row_data) SELECT 'users_setting', to_jsonb(d) FROM d;

WITH d AS (
  DELETE FROM visitors WHERE id IN (
    SELECT id FROM (
      SELECT id, row_number() OVER (PARTITION BY user_id ORDER BY pg_temp.richness(legacy_data) DESC, created_at, id) AS rn
      FROM visitors WHERE user_id IS NOT NULL
    ) s WHERE rn > 1
  ) RETURNING *
)
INSERT INTO _migration_001_duplicates (source_table, row_data) SELECT 'visitors', to_jsonb(d) FROM d;

-- a username may only be claimed once (case-insensitive); later claimants are archived and cleared
WITH dup AS (
  SELECT id FROM (
    SELECT id, row_number() OVER (PARTITION BY lower(username) ORDER BY created_at, id) AS rn
    FROM usernames WHERE username IS NOT NULL
  ) s WHERE rn > 1
), logged AS (
  INSERT INTO _migration_001_duplicates (source_table, row_data)
  SELECT 'usernames(name clash)', to_jsonb(u) FROM usernames u WHERE u.id IN (SELECT id FROM dup)
)
UPDATE usernames SET username = NULL WHERE id IN (SELECT id FROM dup);

-- ---------------------------------------------------------------------------
-- 4. Constraints, foreign keys, indexes
-- ---------------------------------------------------------------------------

CREATE INDEX idx_users_email ON users (lower(email)) WHERE email IS NOT NULL;
CREATE INDEX idx_users_username ON users (username);
CREATE INDEX idx_users_telephone ON users (telephone);

CREATE INDEX idx_users_types_code ON users_types (code) WHERE code IS NOT NULL;
CREATE INDEX idx_users_types_user_type_id ON users_types (user_type_id) WHERE user_type_id IS NOT NULL;

ALTER TABLE users_setting ADD CONSTRAINT users_setting_user_id_key UNIQUE (user_id);
ALTER TABLE users_setting ADD CONSTRAINT users_setting_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE usernames ADD CONSTRAINT usernames_user_id_key UNIQUE (user_id);
ALTER TABLE usernames ADD CONSTRAINT usernames_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE;
CREATE UNIQUE INDEX usernames_username_key ON usernames (lower(username)) WHERE username IS NOT NULL;

ALTER TABLE users_access ADD CONSTRAINT users_access_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE;
CREATE INDEX idx_users_access_user_id ON users_access (user_id);
CREATE INDEX idx_users_access_user_type_code ON users_access (user_type_code);

CREATE INDEX idx_pages_page_id ON pages (page_id) WHERE page_id IS NOT NULL;
CREATE INDEX idx_pages_short_name ON pages (short_name) WHERE short_name IS NOT NULL;
CREATE INDEX idx_pages_access_page_id ON pages_access (page_id);

CREATE INDEX idx_collectibles_farms_cf_id ON collectibles_farms (cf_id);

ALTER TABLE collectibles_farms_bags ADD CONSTRAINT collectibles_farms_bags_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE;
CREATE INDEX idx_collectibles_farms_bags_cf_id ON collectibles_farms_bags (cf_id);
CREATE INDEX idx_collectibles_farms_bags_token_id ON collectibles_farms_bags (token_id);
CREATE INDEX idx_collectibles_farms_bags_user_id ON collectibles_farms_bags (user_id);

ALTER TABLE collectibles_farms_logs ADD CONSTRAINT collectibles_farms_logs_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE;
CREATE INDEX idx_collectibles_farms_logs_cf_id_user_id ON collectibles_farms_logs (cf_id, user_id);
CREATE INDEX idx_collectibles_farms_logs_user_id ON collectibles_farms_logs (user_id);

CREATE INDEX idx_unchained_datas_data_type ON unchained_datas (data_type);
CREATE INDEX idx_unchained_log_datas_data_type_created ON unchained_log_datas (data_type, created_at DESC);

ALTER TABLE visitors ADD CONSTRAINT visitors_user_id_key UNIQUE (user_id);
ALTER TABLE visitors ADD CONSTRAINT visitors_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE;

COMMIT;
