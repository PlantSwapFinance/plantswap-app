import { TextItem } from 'components/Proposal/textItems'

export interface FormState {
  name: string
  body: string
  choices: TextItem[]
  startDate: Date | null
  startTime: Date | null
  endDate: Date | null
  endTime: Date | null
  snapshot: number
}
