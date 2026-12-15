-- Migration 003: log every on-chain transaction sent from the app, linked to the wallet (users.user_id).
--
-- One row per transaction hash. The app writes it once the receipt is known (see
-- src/state/transactions/logTransaction.ts), with the contract, the decoded function
-- (action), its parameters and the outcome. Run once, after 001 and 002 (or on a fresh
-- database, where schema.sql already contains this table).

BEGIN;

CREATE TABLE IF NOT EXISTS transactions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_hash          TEXT NOT NULL UNIQUE,
  user_id          TEXT REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,  -- sender wallet (lowercase)
  chain_id         INTEGER,
  contract_address TEXT,                   -- lowercase address the transaction was sent to
  contract_name    TEXT,                   -- e.g. 'masterGardener', 'Pool 3', 'Router'; NULL when unknown
  action           TEXT,                   -- decoded function name, e.g. 'deposit', 'swapExactTokensForTokens'
  params           JSONB,                  -- decoded function arguments, by name
  summary          TEXT,                   -- the label shown to the user, e.g. 'Stake 10 PLANT'
  status           TEXT,                   -- 'success' | 'failed'
  block_number     INTEGER,
  extra            JSONB NOT NULL DEFAULT '{}',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id_created ON transactions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_action ON transactions (action);

COMMIT;
