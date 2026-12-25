import { formatUnits } from 'ethers'
import type { Donation } from 'config/constants/donations'
import type { RoadmapMilestone } from 'config/constants/roadmap'
import type { ContextApi } from 'contexts/Localization/types'
import { getBscScanLink } from 'utils'
import type { BurnEventRow } from 'utils/calls/burnEvents'
import type { TreePlan, TreeRecord } from './TreeRings'

export interface RoadmapSources {
  milestones: RoadmapMilestone[]
  donations: Donation[]
  /** Null while the burn log is loading, and when it could not be loaded. */
  burns: BurnEventRow[] | null
}

const formatAmount = (amount: number, options: Intl.NumberFormatOptions) => amount.toLocaleString(undefined, options)

/** Everything PlantSwap has on record, for the rings of the tree. */
export const getTreeRecords = ({ milestones, donations, burns }: RoadmapSources, t: ContextApi['t']): TreeRecord[] => {
  const viewTransaction = t('View transaction')
  return [
    ...milestones.map(({ date, text }) => ({
      id: `milestone-${text}`,
      kind: 'milestone' as const,
      date,
      text: t(text),
    })),
    ...donations.map(({ date, amountUsd, recipient, txUrl }) => ({
      id: `donation-${txUrl}`,
      kind: 'donation' as const,
      date,
      text: t('%amount% donated to %recipient%', {
        amount: formatAmount(amountUsd, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }),
        recipient,
      }),
      link: { href: txUrl, label: viewTransaction },
    })),
    ...(burns ?? []).map(({ id, data }) => ({
      id: `burn-${id}`,
      kind: 'burn' as const,
      date: data.burnedAt,
      text: t('%amount% PLANT burned', {
        amount: formatAmount(Number(formatUnits(data.amount, 18)), { maximumFractionDigits: 2 }),
      }),
      link: { href: getBscScanLink(data.txHash, 'transaction'), label: viewTransaction },
    })),
  ]
}

export const getTreePlans = (next: string[], t: ContextApi['t']): TreePlan[] =>
  next.map((text) => ({ id: `plan-${text}`, text: t(text) }))
