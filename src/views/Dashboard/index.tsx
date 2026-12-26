import React from 'react'
import { Route, Routes } from 'react-router-dom'
import { Skeleton } from '@plantswap/uikit'
import Page from 'components/Layout/Page'
import NotFound from '../NotFound'
import Header from './components/Header'
import LoadError from './components/LoadError'
import { ENTITY_PAGES } from './entities'
import { EntityCreatePage, EntityListPage } from './EntityPage'
import Main from './Main'
import useDashboardAccess from './useDashboardAccess'

const DashboardRoutes: React.FC<{ userId: string }> = ({ userId }) => {
  const { pages, failed, reload } = useDashboardAccess(userId)

  if (failed) return <LoadError onRetry={reload} />
  if (!pages) return <Skeleton height="240px" />

  return (
    <Routes>
      <Route index element={<Main pages={pages} />} />
      {ENTITY_PAGES.filter(({ access }) => pages.has(access)).map(({ access, entity, tabs }) => (
        <Route key={access} path={entity.path}>
          <Route index element={<EntityListPage key={access} entity={entity} tabs={tabs} />} />
          <Route path="create" element={<EntityCreatePage key={access} entity={entity} tabs={tabs} />} />
        </Route>
      ))}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

const Dashboard: React.FC<{ userId: string }> = ({ userId }) => {
  if (userId === '0x0') {
    return <NotFound />
  }

  return (
    <Page>
      <Header />
      <DashboardRoutes userId={userId} />
    </Page>
  )
}

export default Dashboard
