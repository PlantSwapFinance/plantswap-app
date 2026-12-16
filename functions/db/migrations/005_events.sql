-- Migration 005: one row per contract event (log emitted by a transaction).
--
-- The app writes each event of a finished transaction (see src/state/transactions/logTransaction.ts).
-- Arguments are kept as JSON by name, so new event types need no new columns.
-- Run after 003 (events reference transactions). Safe to re-run.

BEGIN;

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

COMMIT;
