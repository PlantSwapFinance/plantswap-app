import React, { useCallback, useMemo, useState } from 'react'
import styled from 'styled-components'
import { Pair, Token } from '@pancakeswap/sdk'
import { Text, Flex, CardBody, CardFooter, Button, AddIcon } from '@plantswap/uikit'
import { Link } from 'react-router-dom'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import FullPositionCard from '../../components/PositionCard'
import { useTokenBalancesWithLoadingIndicator } from '../../state/wallet/hooks'
import { usePairs } from '../../hooks/usePairs'
import { toV2LiquidityToken, useTrackedTokenPairs } from '../../state/user/hooks'
import Dots from '../../components/Loader/Dots'
import { AppHeader, AppBody } from '../../components/App'
import Page from '../Page'
import FarmLpPositions from './components/FarmLpPositions'
import useFarmLpPositions, { useFarmTokenPairs } from './hooks/useFarmLpPositions'
import PageWithPonds from './ponds/PageWithPonds'
import { PondPosition, getCardId } from './ponds/pondsModel'

const Body = styled(CardBody)`
  background-color: ${({ theme }) => theme.colors.dropdownDeep};
`

export default function Pool() {
  const { account } = useActiveWeb3React()
  const { t } = useTranslation()

  // fetch the user's balances of all tracked V2 LP tokens
  // plus the LP pairs of all our farms, live and finished, so they show without importing them
  const trackedTokenPairs = useTrackedTokenPairs()
  const farmTokenPairs = useFarmTokenPairs()
  const tokenPairsWithLiquidityTokens = useMemo(() => {
    const seen = new Set<string>()
    return trackedTokenPairs
      .concat(farmTokenPairs)
      .reduce<{ liquidityToken: Token; tokens: [Token, Token] }[]>((pairs, tokens) => {
        const liquidityToken = toV2LiquidityToken(tokens)
        if (!seen.has(liquidityToken.address)) {
          seen.add(liquidityToken.address)
          pairs.push({ liquidityToken, tokens })
        }
        return pairs
      }, [])
  }, [trackedTokenPairs, farmTokenPairs])
  const liquidityTokens = useMemo(
    () => tokenPairsWithLiquidityTokens.map((tpwlt) => tpwlt.liquidityToken),
    [tokenPairsWithLiquidityTokens],
  )
  const [v2PairsBalances, fetchingV2PairBalances] = useTokenBalancesWithLoadingIndicator(
    account ?? undefined,
    liquidityTokens,
  )

  // fetch the reserves for all V2 pools in which the user has a balance
  const liquidityTokensWithBalances = useMemo(
    () =>
      tokenPairsWithLiquidityTokens.filter(({ liquidityToken }) =>
        v2PairsBalances[liquidityToken.address]?.greaterThan('0'),
      ),
    [tokenPairsWithLiquidityTokens, v2PairsBalances],
  )

  const v2Pairs = usePairs(liquidityTokensWithBalances.map(({ tokens }) => tokens))
  const v2IsLoading =
    fetchingV2PairBalances || v2Pairs?.length < liquidityTokensWithBalances.length || v2Pairs?.some((V2Pair) => !V2Pair)

  const { positions: farmLpPositions, isLoading: farmLpPositionsLoading } = useFarmLpPositions()

  const allV2PairsWithLiquidity = v2Pairs.map(([, pair]) => pair).filter((v2Pair): v2Pair is Pair => Boolean(v2Pair))

  const [openCards, setOpenCards] = useState<Record<string, boolean>>({})
  const toggleCard = (id: string) => setOpenCards((cards) => ({ ...cards, [id]: !cards[id] }))
  const openCard = useCallback((position: PondPosition) => {
    const id = getCardId(position)
    setOpenCards((cards) => ({ ...cards, [id]: true }))
    // Once the card has its full height.
    window.requestAnimationFrame(() => {
      const card = document.getElementById(id)
      card?.scrollIntoView({ block: 'nearest' })
      card?.focus({ preventScroll: true })
    })
  }, [])

  const renderBody = () => {
    if (!account) {
      return (
        <Text color="textSubtle" textAlign="center">
          {t('Connect to a wallet to view your liquidity.')}
        </Text>
      )
    }
    if (v2IsLoading) {
      return (
        <Text color="textSubtle" textAlign="center">
          <Dots>{t('Loading')}</Dots>
        </Text>
      )
    }
    const farmLps =
      farmLpPositions.length === 0 && farmLpPositionsLoading ? (
        <Text color="textSubtle" textAlign="center" mt="24px">
          <Dots>{t('Checking your farm LPs')}</Dots>
        </Text>
      ) : (
        <FarmLpPositions positions={farmLpPositions} />
      )
    if (allV2PairsWithLiquidity?.length > 0) {
      return (
        <>
          {allV2PairsWithLiquidity.map((v2Pair, index) => {
            const cardId = getCardId({ id: v2Pair.liquidityToken.address, list: 'wallet' })
            return (
              <FullPositionCard
                key={v2Pair.liquidityToken.address}
                id={cardId}
                tabIndex={-1}
                pair={v2Pair}
                isOpen={Boolean(openCards[cardId])}
                onToggle={() => toggleCard(cardId)}
                mb={index < allV2PairsWithLiquidity.length - 1 ? '16px' : 0}
              />
            )
          })}
          {farmLps}
        </>
      )
    }
    return (
      <>
        {farmLpPositions.length === 0 && (
          <Text color="textSubtle" textAlign="center">
            {t('No liquidity found.')}
          </Text>
        )}
        {farmLps}
      </>
    )
  }

  return (
    <Page>
      <PageWithPonds
        ponds={{
          pairs: allV2PairsWithLiquidity,
          farmPositions: farmLpPositions,
          isLoading: v2IsLoading || farmLpPositionsLoading,
          onOpen: openCard,
        }}
      >
        <AppBody>
          <AppHeader title={t('Your Liquidity')} subtitle={t('Remove liquidity to receive tokens back')} />
          <Body>
            {renderBody()}
            {account && !v2IsLoading && (
              <Flex flexDirection="column" alignItems="center" mt="24px">
                <Text color="textSubtle" mb="8px">
                  {t("Don't see a pool you joined?")}
                </Text>
                <Button id="import-pool-link" variant="secondary" scale="sm" as={Link} to="/find">
                  {t('Find other LP tokens')}
                </Button>
              </Flex>
            )}
          </Body>
          <CardFooter style={{ textAlign: 'center' }}>
            <Button id="join-pool-button" as={Link} to="/add" width="100%" startIcon={<AddIcon color="white" />}>
              {t('Add Liquidity')}
            </Button>
          </CardFooter>
        </AppBody>
      </PageWithPonds>
    </Page>
  )
}
