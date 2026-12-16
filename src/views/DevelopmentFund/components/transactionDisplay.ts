export const shortTransaction = (hash: string) => `${hash.slice(0, 10)}…${hash.slice(-6)}`

export const formatTransactionDate = (timestamp: string) =>
  new Date(timestamp).toLocaleDateString(undefined, { timeZone: 'UTC' })
