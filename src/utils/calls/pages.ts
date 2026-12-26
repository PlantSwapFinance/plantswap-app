import { functionTable } from './netlifyFunctions'

export type PageValues = {
  pageId: string
  pageName: string
  pageShortName: string
  pageDescription: string
}

const pages = functionTable<PageValues, Partial<PageValues>>('pages')
const pagesAccess = functionTable<PageValues, Partial<PageValues>>('pages-access')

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
  readPageAccessByPageId: (pageId: string) => pagesAccess.readBy('pageId', pageId),
  updatePagesAccess: pagesAccess.update,
  deletePagesAccess: pagesAccess.remove,
}
