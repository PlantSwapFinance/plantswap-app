import { Text } from '@plantswap/uikit'
import pagesApi, { PageValues } from 'utils/calls/pages'
import { Details, Meta } from '../components/RowLayout'
import type { AdminEntity } from './types'

const page: Pick<AdminEntity<PageValues>, 'idField' | 'columns' | 'fields' | 'renderRow'> = {
  idField: 'pageId',
  columns: 2,
  fields: [
    { name: 'pageName', label: 'Page name', required: true },
    { name: 'pageShortName', label: 'Page short-name', required: true },
    { name: 'pageDescription', label: 'Page description' },
  ],
  renderRow: ({ pageName, pageShortName, pageDescription }) => (
    <>
      <Details>
        <Text color="textSubtle" fontSize="14px">
          {pageName}
        </Text>
        <Text color="textSubtle" fontSize="14px">
          {pageDescription}
        </Text>
      </Details>
      <Meta>
        <Text color="textSubtle" fontSize="14px">
          #{pageShortName}
        </Text>
      </Meta>
    </>
  ),
}

export const pagesEntity: AdminEntity<PageValues> = {
  ...page,
  path: 'pages',
  text: {
    title: 'Page List',
    description: 'The list of all Esports Central pages',
    create: 'Create a page',
    edit: 'Update a page',
    empty: 'No page yet!',
  },
  api: {
    readAll: pagesApi.readAllPages,
    create: pagesApi.createPages,
    update: pagesApi.updatePages,
    remove: pagesApi.deletePages,
  },
}

/**
 * Not finished: it lists the pages themselves, and deleting a row deletes the page, while creating and editing
 * go to the users access table.
 */
export const pagesAccessEntity: AdminEntity<PageValues> = {
  ...page,
  path: 'pagesAccess',
  text: {
    title: 'Page Access',
    description: 'The list of all Esports Central pages',
    create: 'Create a Page Access',
    edit: 'Update a page access',
    empty: 'No page yet!',
  },
  api: {
    readAll: pagesApi.readAllPages,
    create: pagesApi.createPagesAccess,
    update: pagesApi.updatePagesAccess,
    remove: pagesApi.deletePages,
  },
}
