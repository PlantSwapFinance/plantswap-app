import { Address } from './types'

export interface FixedTermGardenConfig {
  id: '6m' | '1y' | '3y'
  /** Name of the term, passed to `t` */
  label: string
  /** Lock of each deposit, in days. The contract has the final word: see its `term`. */
  days: number
  contractAddress: Address
}

/**
 * One contract per term, each one its own pool of the MasterGardener.
 * A garden is hidden until its address is set (once deployed, added to the MasterGardener and activated).
 */
const fixedTermGardens: FixedTermGardenConfig[] = [
  { id: '6m', label: '6 months', days: 182, contractAddress: { 56: '', 97: '' } },
  { id: '1y', label: '1 year', days: 365, contractAddress: { 56: '', 97: '' } },
  { id: '3y', label: '3 years', days: 1095, contractAddress: { 56: '', 97: '' } },
]

export default fixedTermGardens
