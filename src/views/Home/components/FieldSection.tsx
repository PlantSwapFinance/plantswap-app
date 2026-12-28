import React from 'react'
import styled from 'styled-components'
import { Link as RouterLink } from 'react-router-dom'
import { Button, Flex, Heading, Link, Text } from '@plantswap/uikit'
import TextLink from 'components/Links/TextLink'
import LogoMark from 'components/Brand/LogoMark'
import ConnectWalletButton from 'components/ConnectWalletButton'
import donations from 'config/constants/donations'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { JOURNEY_LINK_CLASS, JOURNEY_ON, JOURNEY_SIZED, JourneyScrim } from '../scene/journeyStyles'
import { reveal } from './reveal'

/** Every donation the fund has made so far, in USD. */
export const DONATED_USD = donations.reduce((sum, { amountUsd }) => sum + amountUsd, 0)

const formatUsd = (value: number): string => `$${value.toLocaleString()}`

const formatMonth = (date: string, locale: string): string =>
  new Date(date).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const Block = styled.div`
  margin-bottom: 48px;

  ${JOURNEY_SIZED} {
    display: flex;
    align-items: center;
    min-height: 96vh;
    margin-bottom: 0;
  }
`

const Words = styled(JourneyScrim)`
  ${reveal}

  ${JOURNEY_SIZED} {
    width: 42%;
    max-width: 470px;
  }
`

const Donations = styled.ul`
  list-style: none;
  margin: 24px 0;
  padding: 0;

  li {
    display: grid;
    grid-template-columns: 1fr 2fr auto;
    gap: 16px;
    padding: 12px 0;
    border-top: 1px solid ${({ theme }) => theme.colors.inputSecondary};
  }
`

const Amount = styled.p`
  font-size: clamp(56px, 7vw, 96px);
  line-height: 1;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: ${({ theme }) => theme.colors.secondary};
  margin-bottom: 16px;
`

/** The scene plants the same mark in a field. */
const DrawnMark = styled.div`
  width: min(240px, 60vw);
  margin: 0 0 24px;

  ${JOURNEY_ON} {
    display: none;
  }
`

const Actions = styled(Flex)`
  flex-wrap: wrap;
  gap: 8px;
`

/** What the fund has done, then the visitor's turn. With the journey on, a field grows into the logo beside it. */
const FieldSection: React.FC = () => {
  const { t, currentLanguage } = useTranslation()
  const { account } = useActiveWeb3React()

  return (
    <>
      <Block>
        <Words>
          <Heading as="h2" scale="lg" mb="16px">
            {t('Donated to the Rainforest Foundation')}
          </Heading>
          <Amount>{formatUsd(DONATED_USD)}</Amount>
          <Text>
            {t(
              'The Development Fund sent it in 2021, in %count% transactions. Each one is on the blockchain for you to check.',
              {
                count: donations.length,
              },
            )}
          </Text>
          <Donations>
            {donations.map(({ amountUsd, date, txUrl }) => (
              <li key={txUrl}>
                <Text bold>{formatUsd(amountUsd)}</Text>
                <Text color="textSubtle">{formatMonth(date, currentLanguage.locale)}</Text>
                <Link
                  className={JOURNEY_LINK_CLASS}
                  external
                  href={txUrl}
                  aria-label={t('Transaction of the %amount% donation', { amount: formatUsd(amountUsd) })}
                >
                  {t('Transaction')}
                </Link>
              </li>
            ))}
          </Donations>
          <TextLink className={JOURNEY_LINK_CLASS} to="/foundation">
            {t('Help choose who comes next')}
          </TextLink>
        </Words>
      </Block>
      <Block>
        <Words>
          <DrawnMark>
            <LogoMark size="100%" grows />
          </DrawnMark>
          <Heading as="h2" scale="xxl" color="secondary" mb="24px">
            {t('Small plants, one big PlantSwap')}
          </Heading>
          <Text mb="24px" fontSize="18px">
            {account
              ? t('Your stakes grow on your own land, at the top of this page.')
              : t('Connect your wallet, and everything you stake grows on your own land at the top of this page.')}
          </Text>
          <Actions>
            {account ? (
              <Button as={RouterLink} to="/gardens">
                {t('Start staking')}
              </Button>
            ) : (
              <ConnectWalletButton />
            )}
            <Button
              as={RouterLink}
              to="/swap?outputCurrency=0x58BA5Bd8872ec18BD360a9592149daed2fC57c69"
              variant="secondary"
            >
              {t('Buy PLANT')}
            </Button>
          </Actions>
        </Words>
      </Block>
    </>
  )
}

export default FieldSection
