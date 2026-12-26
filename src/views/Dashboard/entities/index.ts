import { pagesAccessEntity, pagesEntity } from './pages'
import type { AdminEntity } from './types'
import { usernamesEntity, usersAccessEntity, usersEntity, usersTypeEntity } from './users'

/** Entities shown as tabs of the same page, in tab order. */
const GROUPS: AdminEntity<any>[][] = [
  [usersEntity, usersAccessEntity, usersTypeEntity, usernamesEntity],
  [pagesEntity, pagesAccessEntity],
]

/** The entity pages by the access that opens them, with the tabs each one shows. */
export const ENTITY_PAGES = GROUPS.flatMap((tabs) =>
  tabs.map((entity) => ({ access: `dashboard-${entity.path}`, entity, tabs })),
)
