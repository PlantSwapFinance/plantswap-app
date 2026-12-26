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
  const [visitorExist, setVisitorExist] = useState(false)
  const visitorSearchedRef = useRef(false)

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

  // Visitor lookup runs after `account` changes. Side effects (network calls)
  // must not run in the render body — StrictMode would double-fire them and
  // any re-render before the response resolves would queue an extra request.
  // The ref guards against re-firing across re-renders without triggering one.
  useEffect(() => {
    if (!account || visitorSearchedRef.current) return
    visitorSearchedRef.current = true
    visitorsApi.readVisitorByAddress(account).then((usernames) => {
      if (usernames.length > 0) {
        setVisitorExist(true)
      } else {
        const newVisitor = {
          address: account,
          dateAdded: new Date(),
        }
        if (!visitorExist) {
          visitorsApi
            .createVisitors(newVisitor)
            .then(() => setVisitorExist(true))
            .catch((err) => {
              console.error(err)
            })
        }
      }
    })
    // visitorExist is read from a stale closure intentionally — the original
    // logic gated duplicate visitor creation within a single fetch cycle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
