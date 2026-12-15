-- Migration 007: one row per PLANT burn (a Transfer of PLANT to the dead address).
--
-- Filled by the backfill script (scripts/backfill-burn-events.js) for the whole chain history,
-- and by burnEvents-record for each burn the Development Fund split sends.
-- Amounts are raw token units kept as text, so no precision is lost. Safe to re-run.

CREATE TABLE IF NOT EXISTS burn_events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_hash       TEXT NOT NULL,
  log_index     INTEGER NOT NULL,
  chain_id      INTEGER,
  token_address TEXT,                    -- lowercase: PLANT
  from_address  TEXT,                    -- lowercase: sender of the PLANT Transfer (the wallet, or the pair when a swap burns it)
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
