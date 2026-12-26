import { ContextApi } from 'contexts/Localization/types'
import { FormState } from './types'

export const MINIMUM_TEAM_MEMBERS = 2
export const MINIMUM_ADDRESSES = 1

export const getFormErrors = (formData: FormState, t: ContextApi['t']) => {
  const { name, donationAddress, logoUrl, body, organisationTeam, websiteAndSocialList } = formData
  const errors: { [key: string]: string[] } = {}

  if (!name) {
    errors.name = [t('%field% is required', { field: 'Organisation Name' })]
  }

  if (!donationAddress) {
    errors.donationAddress = [t('%field% is required', { field: 'Donation address' })]
  }

  if (!logoUrl) {
    errors.logoUrl = [t('%field% is required', { field: 'Organisation logo' })]
  }

  if (!body) {
    errors.body = [t('%field% is required', { field: 'Body' })]
  }

  if (organisationTeam.length < MINIMUM_TEAM_MEMBERS) {
    errors.organisationTeam = [t('Please create a minimum of %num% organisationTeam', { num: MINIMUM_TEAM_MEMBERS })]
  }

  const hasEmptyChoice = organisationTeam.some((choice) => !choice.value)
  if (organisationTeam.length === MINIMUM_TEAM_MEMBERS && hasEmptyChoice) {
    errors.organisationTeam = [t('Choices must not be empty')]
  }

  if (websiteAndSocialList.length < MINIMUM_ADDRESSES) {
    errors.websiteAndSocialList = [t('Please create a minimum of %num% organisationTeam', { num: MINIMUM_ADDRESSES })]
  }

  const hasEmptyAddressList = websiteAndSocialList.some((address) => !address.value)
  if (websiteAndSocialList.length === MINIMUM_ADDRESSES && hasEmptyAddressList) {
    errors.websiteAndSocialList = [t('Address must not be empty')]
  }

  return errors
}
