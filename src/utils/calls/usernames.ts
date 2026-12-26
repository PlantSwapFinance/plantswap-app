import { functionTable } from './netlifyFunctions'

export type UsernameValues = {
  userId: string
  username: string
}

const usernames = functionTable<UsernameValues, Partial<UsernameValues>>('usernames')

export default {
  createUsernames: usernames.create,
  readAllUsernames: usernames.readAll,
  readUsername: usernames.read,
  readUsernameByUserId: (userId: string) => usernames.readBy('userId', userId),
  updateUsernames: usernames.update,
  deleteUsernames: usernames.remove,
}
