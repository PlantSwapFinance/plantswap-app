-- Migration 002: run ONLY after verifying the app against the structured schema (001).
-- Drops the original JSON copy and the duplicate archive.
BEGIN;
ALTER TABLE users DROP COLUMN legacy_data;
ALTER TABLE users_types DROP COLUMN legacy_data;
ALTER TABLE users_setting DROP COLUMN legacy_data;
ALTER TABLE users_access DROP COLUMN legacy_data;
ALTER TABLE usernames DROP COLUMN legacy_data;
ALTER TABLE pages DROP COLUMN legacy_data;
ALTER TABLE pages_access DROP COLUMN legacy_data;
ALTER TABLE collectibles_farms DROP COLUMN legacy_data;
ALTER TABLE collectibles_farms_bags DROP COLUMN legacy_data;
ALTER TABLE collectibles_farms_logs DROP COLUMN legacy_data;
ALTER TABLE unchained_datas DROP COLUMN legacy_data;
ALTER TABLE unchained_log_datas DROP COLUMN legacy_data;
ALTER TABLE visitors DROP COLUMN legacy_data;
DROP TABLE IF EXISTS _migration_001_duplicates;
COMMIT;
