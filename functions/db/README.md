# Database

Neon (serverless Postgres), accessed from the Netlify functions in `functions/`.

## Layout

- `schema.sql` – full structured schema for a fresh database.
- `migrations/001_structured_schema.sql` – converts an existing database (old `data JSONB` tables) to the structured schema. Transactional, backfills every typed column from the JSON, de-duplicates (keeps the richest row, archives the rest in `_migration_001_duplicates`) and keeps the original JSON in `legacy_data`.
- `migrations/002_drop_legacy_data.sql` – run after verifying the app; drops `legacy_data` and the duplicate archive.
- `tables.js` – maps the camelCase JSON field names of the API to columns. Add a column here **and** in SQL to promote a field; unmapped fields land in the `extra` JSONB column, so nothing is lost.
- `repo.js` – generic CRUD + handler factory. Every `*-create|read|update|delete|read-by-*.js` function is a one-line stub on top of it.

## Model

- The **wallet address (lowercase)** is the user identity: `users.user_id` is unique and is the target of a foreign key from `usernames`, `users_setting`, `users_access`, `visitors`, `collectibles_farms_bags` and `collectibles_farms_logs` (the API field is `userId`, or `address` for the farm tables / visitors). Wallet values are lowercased on write and on lookup. A missing `users` row is created automatically when a child row is written.
- `transactions` holds one row per on-chain transaction sent from the app (`tx_hash` unique), linked to the sender wallet through `user_id`, with the contract, the decoded function (`action`), its arguments (`params`), the UI summary, status and block. It is written once the receipt is known (`src/state/transactions/logTransaction.ts`) and upserted on the hash.
- `users.transactions_count` is the number of `transactions` rows of the wallet. A trigger keeps it up to date (`migrations/004_users_transactions_count.sql`); it is read-only in the API, so clients cannot write it.
- `events` holds one row per log of a finished transaction (`tx_hash` + `log_index` unique). Its arguments are JSON by name. `user_id` is the sender of the transaction, filled by a trigger (`migrations/005_events.sql`, `006_users_event_counts.sql`).
- Per-user counters on `users`, kept by triggers from `events`: `events_count`, `deposit_count` (Deposit with amount > 0), `harvest_count` (Deposit with amount 0), `withdraw_count` (Withdraw and EmergencyWithdraw), `buy_count` (Purchased, fixed price sale). Read-only in the API.
- `usernames`, `users_setting` and `visitors` have exactly one row per wallet; creating again updates the existing row (upsert). Usernames are unique case-insensitively.
- For a wallet, `users.created_at` reflects the earliest known activity or existing account date. Transactions, events and connected-wallet visits advance `users.updated_at`. Visitors retain the first and latest recorded visit, and transaction or event retries preserve their dates.
- The HTTP API is unchanged (`{ id, data }`, plus `createdAt` / `updatedAt`); `data` is rebuilt from the columns. `PUT`-style updates now merge the provided fields instead of replacing the whole document.
- `unchained_datas.dateAdded/dateUpdated` and `visitors.dateAdded` are no longer stored separately: they are `created_at` / `updated_at`.

## Migrating an existing database

1. Take a Neon branch/backup.
2. Run `migrations/001_structured_schema.sql` in the Neon SQL editor, then deploy this version of the functions (the old functions read `data` and will break on the new schema, so do both together).
3. Check the app, then run `migrations/002_drop_legacy_data.sql`.
4. Run `migrations/003_transactions.sql` (adds the `transactions` table, which references `users`; fresh databases get it from `schema.sql`).
5. Run `migrations/004_users_transactions_count.sql` (adds `users.transactions_count` and its trigger, and backfills it from existing rows).
6. Run `migrations/005_events.sql`, then `migrations/006_users_event_counts.sql` (events table, sender on events, the counters and their triggers; backfills from existing events).
7. Run `migrations/007_burn_events.sql` to add the burn history table.
8. Run `migrations/008_wallet_activity_dates.sql` to update user dates when wallet activity or a visit is recorded.

## Repairing the December 15, 2026 activity import

The seed stored explorer timestamps in `transactions.created_at` and `events.created_at`. It set both tables' `updated_at` to the same import timestamp. Confirm the shared timestamp on the target database. On production it was `2026-12-15 18:30:01.783855+00`.

From this directory, preview the repair with psql configured for the target database.

```sh
psql -X -v ON_ERROR_STOP=1 -v seeded_at='2026-12-15 18:30:01.783855+00' -f repair-seeded-activity.sql
```

Add `-v apply=true` to commit the repair after verifying the counts. The repair uses matching chain rows to find affected wallets and uses their full transaction, event and recorded visit history to calculate dates. A completed batch previews zero remaining rows. Historical return visits can only be included when they were already recorded in `visitors`.
