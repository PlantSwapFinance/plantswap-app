import React from 'react'
import styled from 'styled-components'
import { Button, Flex, HelpIcon, LinkExternal, MetamaskIcon, Skeleton, Text, useTooltip } from '@plantswap/uikit'
import { BASE_BSC_SCAN_URL } from 'config'
import { Token } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import Balance from 'components/Balance'
import { getAddress } from 'utils/addressHelpers'
import { registerToken } from 'utils/wallet'

const HelpTarget = styled.span`
  display: inline-flex;
  margin-left: 4px;
`

/** A question mark that explains what stands before it. */
export const HelpTooltip: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { targetRef, tooltip, tooltipVisible } = useTooltip(children, { placement: 'bottom' })
  return (
    <>
      <HelpTarget ref={targetRef}>
        <HelpIcon color="textSubtle" width="20px" />
      </HelpTarget>
      {tooltipVisible && tooltip}
    </>
  )
}

/** Cards show their details in small text, the table's panel at normal size. */
interface DetailSizeProps {
  small?: boolean
}

interface DetailRowProps extends DetailSizeProps {
  /** Left out on a line that belongs to the one above it. */
  label?: string
  isLoading?: boolean
  tooltip?: React.ReactNode
  children: React.ReactNode
}

export const DetailRow: React.FC<DetailRowProps> = ({ label, isLoading = false, tooltip, small = false, children }) => (
  <Flex mb={small ? '2px' : '8px'} justifyContent="space-between" alignItems="center">
    <Text small={small}>{label && `${label}:`}</Text>
    <Flex alignItems="center">
      {isLoading ? (
        <Skeleton width="90px" height="21px" />
      ) : (
        <>
          {children}
          {tooltip && <HelpTooltip>{tooltip}</HelpTooltip>}
        </>
      )}
    </Flex>
  </Flex>
)

interface AmountRowProps extends Omit<DetailRowProps, 'children'> {
  value: number
  unit: string
  decimals?: number
  prefix?: string
}

export const AmountRow: React.FC<AmountRowProps> = ({ value, unit, decimals = 0, prefix, small, ...props }) => (
  <DetailRow small={small} {...props}>
    <Balance
      small={small}
      fontSize={small ? undefined : '16px'}
      value={value}
      decimals={decimals}
      unit={unit}
      prefix={prefix}
    />
  </DetailRow>
)

interface PoolLinksProps extends DetailSizeProps {
  account: string
  /** The token the links are about. */
  token: Token
  contractAddress: string
  /** Tokens the wallet can be asked to show. */
  walletTokens: Token[]
}

export const PoolLinks: React.FC<PoolLinksProps> = ({
  account,
  token,
  contractAddress,
  walletTokens,
  small = false,
}) => {
  const { t } = useTranslation()
  const rowProps = small
    ? { mb: '2px', justifyContent: 'flex-end' }
    : { mb: '8px', justifyContent: ['flex-end', 'flex-end', 'flex-start'] }
  const canAddTokens = Boolean(account && window.ethereum?.isMetaMask)

  const links = [
    { label: t('See Token Info'), href: `https://plantswap.info/token/${getAddress(token.address)}` },
    { label: t('View Project Site'), href: token.projectLink },
    { label: t('View Contract'), href: contractAddress && `${BASE_BSC_SCAN_URL}/address/${contractAddress}` },
  ].filter(({ href }) => href)

  return (
    <>
      {links.map(({ label, href }) => (
        <Flex key={label} {...rowProps}>
          <LinkExternal href={href} bold={false} small={small}>
            {label}
          </LinkExternal>
        </Flex>
      ))}
      {canAddTokens &&
        walletTokens.map(({ symbol, address, decimals }) => (
          <Flex key={symbol} {...rowProps}>
            <Button
              variant="text"
              p="0"
              height="auto"
              // It rejects when the user says no, which needs no answer.
              onClick={() => registerToken(getAddress(address), symbol, decimals).catch(console.error)}
            >
              <Text color="primary" fontSize={small ? '14px' : '16px'}>
                {t('Add %symbol% to Metamask', { symbol })}
              </Text>
              <MetamaskIcon ml="4px" />
            </Button>
          </Flex>
        ))}
    </>
  )
}
