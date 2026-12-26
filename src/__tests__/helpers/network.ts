/**
 * Tests that read the chain are slow and fail when a public node does, so they only run on request:
 *
 *   NETWORK_TESTS=1 bun test src/__tests__/config
 */
const isEnabled = Boolean(process.env.NETWORK_TESTS)

// .env.test points the address helpers at the testnet, while the nodes and the config are those of BSC.
if (isEnabled) process.env.REACT_APP_CHAIN_ID = '56'

export const describeNetwork = isEnabled ? describe : describe.skip
