# PlantSwap app

Vite + React + TypeScript dApp (PlantSwap.finance frontend). Uses `@plantswap/uikit` from the sibling `plantswapfinance-toolkit` repo.

## Commands

Package manager is **Yarn 4** (`packageManager` in `package.json`); Node version is in `.nvmrc`. Do not use npm.

- `yarn` — install dependencies
- `yarn start` — dev server (Vite)
- `yarn build` — production build (`vite build`, then sitemap generation, prerender and `yarn discoverability:check`)
- `yarn lint` — ESLint over `src/**/*.{js,jsx,ts,tsx}`
- `yarn format:check` / `yarn format:write` — Prettier check / fix
- `npx tsc --noEmit` — type-check

There is currently no `test` script in `package.json`, although tests live in `src/__tests__` and `CONTRIBUTING.md` mentions `yarn test`. Check before relying on it.

## Where things live

- `src/components` — generic shared components
- `src/views` — one folder per page/route; entry point is the route's root component
- `src/config` — config files and ABIs
- `src/state` — Redux global state; `src/contexts` — non-Redux contexts
- `src/hooks`, `src/utils` — generic hooks and helpers
- `functions/` — serverless functions; `scripts/` — sitemap, prerender and LP APR scripts
- `.env.example` — required env vars; put local overrides in `.env.development.local`

## Conventions

- Match existing style: ESLint (`.eslintrc`) and Prettier (`.prettierrc`) are authoritative.
- Run `yarn lint` and `yarn format:check` before committing.
- See `CONTRIBUTING.md` for setup and i18n (Crowdin) details.
