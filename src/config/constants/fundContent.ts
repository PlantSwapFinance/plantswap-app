import { DEVELOPMENT_FUND_SPLIT, DEVELOPMENT_FUND_WALLET } from './fundWallets'

export const FUND_TITLE = 'Development Fund'
export const FUND_SPLIT_TITLE = 'How is the Development Fund split?'
export const FUND_SPLIT = [
  { share: DEVELOPMENT_FUND_SPLIT.trees / 100, icon: '🌲', label: 'Tree planting' },
  { share: DEVELOPMENT_FUND_SPLIT.burn / 100, icon: '🔥', label: 'PLANT burns' },
  { share: DEVELOPMENT_FUND_SPLIT.treasury / 100, icon: '💸', label: 'Treasury operating expenses' },
]
export const FUND_SPLIT_ANSWER = `PlantSwap allocates ${FUND_SPLIT[0].share}% of the Development Fund to tree planting, ${FUND_SPLIT[1].share}% to PLANT burns, and ${FUND_SPLIT[2].share}% to treasury operating expenses.`
export const FUND_SOURCE =
  'The fund receives new PLANT created with farming rewards, deposit fees from some gardens, part of the vertical garden rewards, a share of the fixed price sale, and donations.'
export const FUND_EXPLORER_URL = `https://bscscan.com/address/${DEVELOPMENT_FUND_WALLET}`
