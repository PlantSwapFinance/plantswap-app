# 🌱 PlantSwap app

[![Netlify Status](https://api.netlify.com/api/v1/badges/9a9dfae5-b8ad-4ea6-a2b9-ba360e0d0903/deploy-status)](https://app.netlify.com/sites/plantswap/deploys)

The web app of [PlantSwap](https://plantswap.finance), a DeFi app on BNB Smart Chain. You can swap BEP-20 tokens, farm and stake to earn PLANT, collect NFTs and vote. 45% of the project's Development Fund is set aside for planting trees.

- [What PlantSwap is](https://plantswap.finance/project)
- [Documentation](https://plantswap.finance/documentation)
- [PLANT token](https://plantswap.finance/plant-token)
- [Contract addresses](https://plantswap.finance/documentation/contracts)
- [Developer reference](https://plantswap.finance/documentation/developers)

## Run it

You need the Node version in `.nvmrc`. The package manager is Yarn 4, through Corepack.

```
corepack enable
yarn
yarn start
```

Copy the variables you need from `.env.example` to `.env.development.local`.

With Docker: `docker-compose up`

## Commands

| Command | What it does |
| --- | --- |
| `yarn build` | Production build, sitemap, prerendered pages and discoverability check |
| `yarn lint` | ESLint |
| `yarn format:check` | Prettier |
| `yarn content:snapshot` | Refresh the on-chain figures used in the documentation |
| `yarn content:charts` | Redraw the charts used in the documentation |

## Related repositories

- [plantswapfinance-contracts](https://github.com/PlantSwapFinance/plantswapfinance-contracts): smart contracts
- [plantswapfinance-toolkit](https://github.com/PlantSwapFinance/plantswapfinance-toolkit): UI components

See [CONTRIBUTING.md](CONTRIBUTING.md) to contribute.
