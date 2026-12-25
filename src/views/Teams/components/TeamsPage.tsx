import React from 'react'
import { useProfile } from 'state/profile/hooks'
import PageHeader from 'components/PageHeader'
import Page from 'components/Layout/Page'
import { useWorldAvailable } from 'components/World'
import HeaderWrapper from 'views/Profile/components/HeaderWrapper'
import NoProfileCard from './NoProfileCard'
import TeamHeader from './TeamHeader'

/** The teams' title, above a page. */
const TeamsPage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isInitialized, profile } = useProfile()
  const callout = isInitialized && !profile && <NoProfileCard />

  if (useWorldAvailable()) {
    return (
      <>
        <PageHeader>
          <TeamHeader />
        </PageHeader>
        <Page>
          {callout}
          {children}
        </Page>
      </>
    )
  }
  return (
    <Page>
      {callout}
      <HeaderWrapper>
        <TeamHeader />
      </HeaderWrapper>
      {children}
    </Page>
  )
}

export default TeamsPage
