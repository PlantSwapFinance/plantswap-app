import React from 'react'
import { Route, Routes } from 'react-router-dom'
import { EndPage } from '@plantswap/uikit'
import Page from 'components/Layout/Page'
import TitledPage from 'components/TitledPage'
import PageLoader from 'components/Loader/PageLoader'
import { useProfile } from 'state/profile/hooks'
import { useFetchAchievements } from 'state/achievements/hooks'
import { useFetchTasks } from 'state/tasks/hooks'
import ProfileCreation from './ProfileCreation'
import Header from './components/Header'
import HeaderWrapper from './components/HeaderWrapper'
import TaskCenter from './TaskCenter'
import PublicProfile from './PublicProfile'
import useActiveWeb3React from '../../hooks/useActiveWeb3React'

const Profile = () => {
  const { isInitialized, isLoading, hasProfile } = useProfile()
  const { account } = useActiveWeb3React()

  useFetchAchievements()
  useFetchTasks()

  if (!isInitialized || isLoading) {
    return <PageLoader />
  }

  if (account && !hasProfile) {
    return (
      <Page>
        <ProfileCreation />
      </Page>
    )
  }

  return (
    <TitledPage frame={HeaderWrapper} title={<Header />}>
      <Routes>
        <Route index element={<PublicProfile />} />
        <Route path="tasks" element={<TaskCenter />} />
      </Routes>
      <EndPage />
    </TitledPage>
  )
}

export default Profile
