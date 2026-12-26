import pagesApi from 'utils/calls/pages'
import usernamesApi from 'utils/calls/usernames'
import usersApi from 'utils/calls/users'
import type { FieldOption } from './types'

/** Rows without the column to choose by cannot be picked. */
const toOptions = <Data>(rows: { data: Data }[], valueKey: keyof Data, labelKey: keyof Data): FieldOption[] =>
  rows
    .filter(({ data }) => data[valueKey])
    .map(({ data }) => ({ value: String(data[valueKey]), label: String(data[labelKey] || data[valueKey]) }))

export const readUserTypeOptions = async () =>
  toOptions(await usersApi.readAllUsersType(), 'userTypeCode', 'userTypeCode')

export const readUsernameOptions = async () => toOptions(await usernamesApi.readAllUsernames(), 'userId', 'username')

export const readPageOptions = async () => toOptions(await pagesApi.readAllPages(), 'pageShortName', 'pageName')
