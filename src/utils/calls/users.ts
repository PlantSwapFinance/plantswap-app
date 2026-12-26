import { functionTable } from './netlifyFunctions'

export interface UserInput {
  userId: string
  username?: string
  userType?: string
  password?: string
  email?: string
  telephone?: string
  hasRegistered?: boolean
  profile?: unknown
}

export type UserAccessValues = {
  userAccessId: string
  /** Who gets the access: every user of a type ('userType') or one user ('userId'). */
  userAccessType: string
  userId: string
  userTypeCode: string
  userAccessPageShortName: string
  userAccessPagesActionId: string
}

export type UserTypeValues = {
  userTypeId: string
  userTypeName: string
  userTypeCode: string
  userTypeInternalDescription: string
  userTypePublicDescription: string
}

const users = functionTable<UserInput, Partial<UserInput>>('users')
const usersAccess = functionTable<UserAccessValues, Partial<UserAccessValues>>('users-access')
const usersSetting = functionTable<{ userId: string }>('users-setting')
const usersTypes = functionTable<UserTypeValues, Partial<UserTypeValues>>('usersTypes')

export default {
  createUsers: users.create,
  readAllUsers: users.readAll,
  readUser: users.read,
  readUserByUserId: (userId: string) => users.readBy('userId', userId),
  readUserByUsername: (username: string) => users.readBy('username', username),
  readUserByEmail: (email: string) => users.readBy('email', email),
  readUserByTelephone: (telephone: string) => users.readBy('telephone', telephone),
  updateUsers: users.update,
  deleteUsers: users.remove,
  // User Access
  createUsersAccess: usersAccess.create,
  readAllUsersAccess: usersAccess.readAll,
  readUserAccess: usersAccess.read,
  readUserAccessByUserId: (userId: string) => usersAccess.readBy('userId', userId),
  readUserAccessByUserTypeCode: (userTypeCode: string) => usersAccess.readBy('userTypeCode', userTypeCode),
  updateUsersAccess: usersAccess.update,
  deleteUsersAccess: usersAccess.remove,
  // User Setting
  createUsersSetting: usersSetting.create,
  readAllUsersSetting: usersSetting.readAll,
  readUserSetting: usersSetting.read,
  readUserSettingByUserId: (userId: string) => usersSetting.readBy('userId', userId),
  updateUsersSetting: usersSetting.update,
  deleteUsersSetting: usersSetting.remove,
  // UserTypes
  createUsersType: usersTypes.create,
  readAllUsersType: usersTypes.readAll,
  readUsersType: usersTypes.read,
  readUsersTypesByUsersTypeId: (userTypeId: string) => usersTypes.readBy('usersTypeId', userTypeId),
  updateUsersType: usersTypes.update,
  deleteUsersType: usersTypes.remove,
}
