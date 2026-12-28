import React, { useEffect, useRef, useState } from 'react'
import { ResetCSS } from '@plantswap/uikit'
import RouteErrorBoundary from 'components/RouteErrorBoundary'
import BigNumber from 'bignumber.js'
import Cookies from 'js-cookie'
import useEagerConnect from 'hooks/useEagerConnect'
import useTrackWalletConnect from 'hooks/useTrackWalletConnect'
import { useWalletBloom } from 'components/Effects3D'
import visitorsApi from 'utils/calls/visitors'
import { useMeasureBlockTime, usePollBlockNumber } from 'state/block/hooks'
import { usePollCoreFarmData } from 'state/farms/hooks'
import { useFetchProfile } from 'state/profile/hooks'
import { DatePickerPortal } from 'components/DatePicker'
import GlobalStyle from './style/Global'
import Menu from './components/Menu'
import PageMeta from './components/Layout/PageMeta'
import SuspenseWithChunkError from './components/SuspenseWithChunkError'
import { ToastListener } from './contexts/ToastsContext'
import PageLoader from './components/Loader/PageLoader'
import EasterEgg from './components/EasterEgg'
import { WorldStage } from './components/World'
import WrongNetworkBanner from './components/WrongNetworkBanner'
import SiteFooter from './components/SiteFooter'
import PageGuide from './components/PageGuide'
import AppRoutes from './AppRoutes'
import useActiveWeb3React from './hooks/useActiveWeb3React'

// This config is required for number formatting
BigNumber.config({
  EXPONENTIAL_AT: 1000,
  DECIMAL_PLACES: 80,
})

const App: React.FC = () => {
  const [userId, setUserId] = useState('0x0')
  const [userIdLoaded, setUserIdLoaded] = useState(false)
  const [userIdCreated, setUserIdCreated] = useState(false)
  const { account } = useActiveWeb3React()
  const recordedVisitor = useRef<string | undefined>(undefined)

  if (userId && userId !== '0x0') {
    Cookies.set('userId', userId, { path: '/' })
  } else if (!userIdLoaded) {
    const getUserId = Cookies.get('userId')
    if (getUserId) {
      setUserId(getUserId)
      setUserIdLoaded(true)
    } else if (!userIdLoaded) {
      const localUserId = localStorage.getItem('userId')
      if (localUserId) {
        setUserId(localUserId)
        setUserIdLoaded(true)
      } else if (!userIdCreated) {
        setUserId('0x0')
        setUserIdCreated(true)
      }
    }
  }

  useEffect(() => {
    const wallet = account?.toLowerCase()
    if (recordedVisitor.current === wallet) return
    recordedVisitor.current = wallet
    if (wallet) visitorsApi.createVisitors({ address: wallet }).catch(console.error)
  }, [account])

  usePollBlockNumber()
  useMeasureBlockTime()
  useEagerConnect()
  useTrackWalletConnect()
  useWalletBloom()
  useFetchProfile()
  usePollCoreFarmData()

  return (
    <>
      <PageMeta />
      <ResetCSS />
      <GlobalStyle />
      <Menu>
        <WorldStage>
          <WrongNetworkBanner />
          <RouteErrorBoundary>
            <SuspenseWithChunkError fallback={<PageLoader />}>
              <AppRoutes userId={userId} />
            </SuspenseWithChunkError>
          </RouteErrorBoundary>
          <PageGuide />
          <SiteFooter />
        </WorldStage>
      </Menu>
      <EasterEgg iterations={2} />
      <ToastListener />
      <DatePickerPortal />
    </>
  )
}

export default React.memo(App)
