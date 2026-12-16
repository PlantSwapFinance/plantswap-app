export interface Donation {
  /** Amount in USD */
  amountUsd: number
  recipient: string
  date: string
  chain: string
  /** Transaction of the donation, with the explorer of the chain it was sent on */
  txUrl: string
}

/** Donations made with the tree planting share of the Development Fund, newest first. */
const donations: Donation[] = [
  {
    amountUsd: 250,
    recipient: 'Rainforest Foundation',
    date: '2021-07-05T13:21:12.000Z',
    chain: 'Ethereum',
    txUrl: 'https://etherscan.io/tx/0xdcda28b246ba81a9068a9db599f41bccc90f17b65799eb8c5835b3a8cc631ee0',
  },
  {
    amountUsd: 4200,
    recipient: 'Rainforest Foundation',
    date: '2021-06-02T20:55:08.000Z',
    chain: 'Ethereum',
    txUrl: 'https://etherscan.io/tx/0xdbeac34c17995294466e4248e31db05f646e79980c1ebfad8034a198cd151c79',
  },
  {
    amountUsd: 6000,
    recipient: 'Rainforest Foundation',
    date: '2021-05-03T13:43:41.000Z',
    chain: 'Ethereum',
    txUrl: 'https://etherscan.io/tx/0xd40c9d84e75c3169aeb5cb6831782ed4438216932e172720a54804fbf0f73f9b',
  },
  {
    amountUsd: 50,
    recipient: 'Rainforest Foundation',
    date: '2021-05-03T12:40:28.000Z',
    chain: 'Ethereum',
    txUrl: 'https://etherscan.io/tx/0x967c5ad8c523406f0515dc7a98faaf942946008531c3a066ca9aec6146b3d56f',
  },
]

export default donations
