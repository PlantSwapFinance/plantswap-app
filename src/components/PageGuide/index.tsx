import React, { lazy, Suspense } from 'react'
import { useLocation } from 'react-router-dom'
import { getIndexableRoute } from 'config/constants/meta'
import { getContentRoute } from 'config/content/registry'

const Guide = lazy(() => import('./Guide'))

/** Explains the current app page below its content. Pages that are documentation themselves have none. */
const PageGuide: React.FC = () => {
  const { pathname } = useLocation()
  const route = getIndexableRoute(pathname)

  if (!route || getContentRoute(route.path)) return null

  return (
    <Suspense fallback={null}>
      <Guide path={route.path} />
    </Suspense>
  )
}

export default PageGuide
