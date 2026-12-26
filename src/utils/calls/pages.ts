import { functionTable } from './netlifyFunctions'

export type PageValues = {
  pageId: string
  pageName: string
  pageShortName: string
  pageDescription: string
}

const pages = functionTable<PageValues, Partial<PageValues>>('pages')
// These read and write the users access table, not the `pages-access-*` functions.
const pagesAccess = functionTable<PageValues>('users-access')

export default {
  createPages: pages.create,
  readAllPages: pages.readAll,
  readPage: pages.read,
  readPageByPageId: (pageId: string) => pages.readBy('pageId', pageId),
  updatePages: pages.update,
  deletePages: pages.remove,
  // Page Access
  createPagesAccess: pagesAccess.create,
  readAllPagesAccess: pagesAccess.readAll,
  readPageAccess: pagesAccess.read,
  readPageAccessByPageId: (userId: string) => pagesAccess.readBy('userId', userId),
  updatePagesAccess: pagesAccess.update,
  deletePagesAccess: pagesAccess.remove,
}
