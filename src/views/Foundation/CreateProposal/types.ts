import { TextItem } from 'components/Proposal/textItems'

export interface FormState {
  name: string
  body: string
  donationAddress: string
  teamId: number
  logoUrl: string
  organisationTeam: TextItem[]
  websiteAndSocialList: TextItem[]
}
