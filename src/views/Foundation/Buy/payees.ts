/** Known sale payees (lowercase address -> label), so the split reads as purposes rather than addresses */
const PAYEE_LABELS: Record<string, string> = {
  '0xcab64a8d400fd7d9f563292e6135285fd9e54980': 'Foundation',
  '0xe5ea440ff25472b09ba31371bf154ed05f1d0182': 'Buy back & burn',
  '0x48ed3104659c4ae85ca655bb37b1e6737adc67b3': 'Operating expenses',
}

const shortAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`

export const getPayeeName = (account: string, t: (key: string) => string): string => {
  const label = PAYEE_LABELS[account.toLowerCase()]
  return label ? t(label) : shortAddress(account)
}
