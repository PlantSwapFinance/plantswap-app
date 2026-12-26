import bcrypt from 'bcryptjs'
import emailjs from '@emailjs/browser'
import { Text } from '@plantswap/uikit'
import usernamesApi, { UsernameValues } from 'utils/calls/usernames'
import usersApi, { UserAccessValues, UserTypeValues } from 'utils/calls/users'
import { Details, IconText, Meta } from '../components/RowLayout'
import { readPageOptions, readUsernameOptions, readUserTypeOptions } from './options'
import type { AdminEntity } from './types'

export type UserValues = {
  userId: string
  username: string
  userType: string
  password: string
  email: string
  telephone: string
}

const EMAIL_REGEX =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/

/** Off unless asked for: the email goes out through a real account, and still carries another project's name. */
const SENDS_INVITATIONS = import.meta.env.REACT_APP_SEND_USER_INVITATIONS === 'true'

/** Emails a new user that the account exists. The password stays out of it. */
const sendInvitation = ({ username, userType, email, telephone }: UserValues) => {
  const { origin } = window.location
  return emailjs.send(
    'gmail_marc_esportscentra',
    'template_basic',
    {
      emailSubject: 'Your ESportsCentral account has been created!',
      emailBody: `Your account on ${origin} has been created!\n\n\n${origin}`,
      username,
      userType,
      email,
      telephone,
    },
    { publicKey: 'user_JLozWFTpRTLvTUI0DUZAC' },
  )
}

export const usersEntity: AdminEntity<UserValues> = {
  path: 'users',
  idField: 'userId',
  columns: 2,
  text: {
    title: 'User List',
    description: 'The list of all Esports Central users',
    create: 'Create User/Create a invitation',
    edit: 'Update a user',
    empty: 'No user yet!',
  },
  fields: [
    { name: 'username', label: 'Username', required: true },
    { name: 'userType', label: 'User Type', options: readUserTypeOptions },
    { name: 'password', label: 'Password', type: 'password', required: true, createOnly: true },
    {
      name: 'email',
      label: 'Email',
      required: 'create',
      validate: (email) => (EMAIL_REGEX.test(email) ? undefined : 'This email is not valid'),
    },
    { name: 'telephone', label: 'Telephone' },
  ],
  api: {
    readAll: usersApi.readAllUsers,
    create: (values) =>
      usersApi.createUsers({ ...values, password: bcrypt.hashSync(values.password, bcrypt.genSaltSync(10)) }),
    update: usersApi.updateUsers,
    remove: usersApi.deleteUsers,
  },
  afterCreate: SENDS_INVITATIONS
    ? { run: sendInvitation, message: 'The user was created, but the invitation email was not sent.' }
    : undefined,
  renderRow: ({ userId, username, email, userType }) => (
    <>
      <Details>
        <Text color="textSubtle" fontSize="18px" bold>
          {username}
        </Text>
        <Text color="textSubtle" fontSize="18px">
          {email}
        </Text>
      </Details>
      <Meta>
        <Text color="textSubtle" fontSize="12px">
          id: {userId}
        </Text>
        {userType && (
          <Text color="textSubtle" fontSize="14px">
            #{userType}
          </Text>
        )}
      </Meta>
    </>
  ),
}

export const usersAccessEntity: AdminEntity<UserAccessValues> = {
  path: 'usersAccess',
  idField: 'userAccessId',
  columns: 2,
  text: {
    title: 'User Access',
    description: 'The list of all Esports Central users',
    create: 'Create a User Access',
    edit: 'Update a user access',
    empty: 'No user access yet!',
  },
  fields: [
    {
      name: 'userAccessType',
      label: 'User Access Type',
      required: true,
      options: [
        { value: 'userType', label: 'User Type' },
        { value: 'userId', label: 'User Id' },
      ],
    },
    {
      name: 'userTypeCode',
      label: 'User Access UserTypeCode',
      options: readUserTypeOptions,
      isVisible: ({ userAccessType }) => userAccessType !== 'userId',
    },
    {
      name: 'userId',
      label: 'User Access UserId',
      options: readUsernameOptions,
      isVisible: ({ userAccessType }) => userAccessType === 'userId',
    },
    { name: 'userAccessPageShortName', label: 'User Access Page ShortName', options: readPageOptions },
    { name: 'userAccessPagesActionId', label: 'User Access PagesActionId' },
  ],
  api: {
    readAll: usersApi.readAllUsersAccess,
    create: usersApi.createUsersAccess,
    update: usersApi.updateUsersAccess,
    remove: usersApi.deleteUsersAccess,
  },
  renderRow: ({ userAccessType, userId, userTypeCode, userAccessPageShortName }) => (
    <>
      <Details>
        <IconText icon={userAccessType === 'userId' ? 'user' : 'edit'} fontSize="20px">
          {userAccessType === 'userId' ? userId : userTypeCode}
        </IconText>
        <Text color="textSubtle" fontSize="16px" ml="2vw" bold>
          {userAccessType}
        </Text>
      </Details>
      <Meta>
        <IconText icon="page">{userAccessPageShortName}</IconText>
      </Meta>
    </>
  ),
}

export const usersTypeEntity: AdminEntity<UserTypeValues> = {
  path: 'usersType',
  idField: 'userTypeId',
  columns: 1,
  text: {
    title: 'User Type',
    description: 'The list of all Esports Central users',
    create: 'Create User Type',
    edit: 'Update a user type',
    empty: 'No user type yet!',
  },
  fields: [
    { name: 'userTypeName', label: 'UserType name', required: true },
    { name: 'userTypeCode', label: 'UserType #code', required: true },
    { name: 'userTypeInternalDescription', label: 'UserType internal description' },
    { name: 'userTypePublicDescription', label: 'UserType public description' },
  ],
  api: {
    readAll: usersApi.readAllUsersType,
    create: usersApi.createUsersType,
    update: usersApi.updateUsersType,
    remove: usersApi.deleteUsersType,
  },
  renderRow: ({ userTypeName, userTypeCode, userTypeInternalDescription, userTypePublicDescription }, t) => (
    <>
      <Details>
        <Text color="textSubtle" fontSize="20px" bold>
          {userTypeName}
        </Text>
        <Text color="textSubtle" fontSize="14px">
          {t('Internal')}: {userTypeInternalDescription}
        </Text>
        <Text color="textSubtle" fontSize="14px">
          {t('Public')}: {userTypePublicDescription}
        </Text>
      </Details>
      <Meta>
        <IconText icon="edit">#{userTypeCode}</IconText>
      </Meta>
    </>
  ),
}

export const usernamesEntity: AdminEntity<UsernameValues> = {
  path: 'usernames',
  idField: 'userId',
  columns: 2,
  text: {
    title: 'Username List',
    description:
      'The list of all Esports Central usernames used by active profile, username blocked, reserved or retired.',
    create: 'Reserve/Block a username',
    empty: 'No user yet!',
  },
  fields: [{ name: 'username', label: 'Username', required: true }],
  api: {
    readAll: usernamesApi.readAllUsernames,
    create: usernamesApi.createUsernames,
    remove: usernamesApi.deleteUsernames,
  },
  renderRow: ({ userId, username }) => (
    <Details>
      <Text color="textSubtle" fontSize="18px" bold>
        {username || userId}
      </Text>
    </Details>
  ),
}
