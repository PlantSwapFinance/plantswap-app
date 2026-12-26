import React, { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card, CardBody, Heading, Text } from '@plantswap/uikit'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
import { DEVELOPMENT_FUND_WALLET, PLANTSWAP_MAIN_WALLET } from 'config/constants/fundWallets'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import usePersistState from 'hooks/usePersistState'
import DonationTable from '../components/DonationTable'
import FixedPriceSaleControls from './FixedPriceSaleControls'
import { sameAddress } from './format'
import FundSaleCard from './FundSaleCard'
import MasterGardenerControls from './MasterGardenerControls'
import { isPlant } from './routerQuotes'
import { isNative } from './tokenRows'
import TokensHeldCard from './TokensHeldCard'
import useWalletTokenBalances from './useWalletTokenBalances'
import WalletInfoCard from './WalletInfoCard'
import { findMode, Mode, MODE_WALLETS } from './wallets'
import WalletTabs from './WalletTabs'

const FundSplit: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const [searchParams, setSearchParams] = useSearchParams()
  const [refreshKey, setRefreshKey] = useState(0)
  const [extraTokens, setExtraTokens] = usePersistState([], {
    localStorageKey: 'plantswap_fund_split_extra_tokens',
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const selected = searchParams.get('wallet') ?? undefined
  const mode = findMode(selected)
  const wallet = MODE_WALLETS[mode].find((address) => sameAddress(address, selected)) ?? MODE_WALLETS[mode][0]
  const { balances, isLoading, error } = useWalletTokenBalances(wallet, extraTokens, refreshKey)
  const refresh = useCallback(() => setRefreshKey((key) => key + 1), [])

  const selectWallet = (address: string) =>
    setSearchParams((params) => {
      const next = new URLSearchParams(params)
      if (address === DEVELOPMENT_FUND_WALLET) next.delete('wallet')
      else next.set('wallet', address.toLowerCase())
      return next
    })

  const showWallet = (address: string) => {
    selectWallet(address)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const addToken = (address: string) => {
    if (!extraTokens.some((existing: string) => sameAddress(existing, address))) {
      setExtraTokens([...extraTokens, address])
    }
  }

  return (
    <>
      <PageHeader>
        <Heading as="h1" scale="xxl" color="secondary" mb="24px">
          {t('PlantSwap wallets')}
        </Heading>
        <Heading scale="lg" color="text">
          {t(
            'Split the Development Fund fees 45/45/10, burn PLANT with what the burn wallet collects, and run the sale and the MasterGardener from the main wallet',
          )}
        </Heading>
      </PageHeader>
      <Page>
        <WalletTabs mode={mode} wallet={wallet} onSelect={selectWallet} />
        <WalletInfoCard mode={mode} wallet={wallet} holdsNative={balances.some(isNative)} onShowWallet={showWallet} />
        <TokensHeldCard
          mode={mode}
          wallet={wallet}
          balances={balances}
          isLoading={isLoading}
          failed={error !== null}
          onRefresh={refresh}
          onAddToken={addToken}
        />
        {mode === Mode.DEVELOPMENT_FUND && (
          <FundSaleCard
            balance={balances.find(isPlant)?.balance ?? 0n}
            canSend={sameAddress(account, wallet)}
            onSent={refresh}
          />
        )}
        {mode === Mode.TREE_PLANTING && (
          <Card mb="24px">
            <CardBody>
              <Heading scale="md" mb="8px">
                {t('Last donations')}
              </Heading>
              <Text color="textSubtle" small mb="12px">
                {t('Each donation links to its transaction, so anyone can check it.')}
              </Text>
              <DonationTable />
            </CardBody>
          </Card>
        )}
        {/* The PlantSwap Manager wallet owns the sale and the MasterGardener. */}
        {wallet === PLANTSWAP_MAIN_WALLET && (
          <>
            <FixedPriceSaleControls />
            <MasterGardenerControls />
          </>
        )}
      </Page>
    </>
  )
}

export default FundSplit
