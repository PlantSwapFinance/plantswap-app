import React, { useState } from 'react'
import styled from 'styled-components'
import {
  Box,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardRibbon,
  ExpandableLabel,
  Flex,
  Heading,
  Text,
} from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import ConnectWalletButton from 'components/ConnectWalletButton'

const StyledCard = styled(Card)<{ $isFinished: boolean }>`
  max-width: 352px;
  margin: 0 8px 24px;
  display: flex;
  flex-direction: column;
  align-self: baseline;
  position: relative;
  color: ${({ $isFinished, theme }) => theme.colors[$isFinished ? 'textDisabled' : 'secondary']};
  box-shadow: 0px 1px 4px rgba(25, 19, 38, 0.15);

  ${({ theme }) => theme.mediaQueries.sm} {
    margin: 0 12px 46px;
  }
`

const StyledCardInner = styled(Box)`
  background: ${({ theme }) => theme.card.background};
  border-radius: ${({ theme }) => theme.radii.card};
`

type HeaderGradient = 'cardHeader' | 'bubblegum' | 'newTrees'

const StyledCardHeader = styled(CardHeader)<{ $background: HeaderGradient; $isFinished: boolean }>`
  background: ${({ $isFinished, $background, theme }) =>
    $isFinished ? theme.colors.backgroundDisabled : theme.colors.gradients[$background]};
  border-radius: ${({ theme }) => `${theme.radii.card} ${theme.radii.card} 0 0`};
`

const ExpandableButtonWrapper = styled(Flex)`
  align-items: center;
  justify-content: space-between;
  button {
    padding: 0;
  }
`

const Details = styled(Flex)`
  flex-direction: column;

  svg {
    height: 14px;
    width: 14px;
  }
`

interface PoolCardProps {
  account: string
  isFinished: boolean
  title: string
  subtitle: string
  description?: string
  image: React.ReactNode
  headerBackground: HeaderGradient
  apr: React.ReactNode
  /** What a connected wallet can do. Without one the card asks for it. */
  actions: React.ReactNode
  /** Says what kind of pool it is. */
  tag: React.ReactNode
  /** Opened from the foot of the card. */
  details: React.ReactNode
}

const PoolCard: React.FC<PoolCardProps> = ({
  account,
  isFinished,
  title,
  subtitle,
  description,
  image,
  headerBackground,
  apr,
  actions,
  tag,
  details,
}) => {
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(false)
  // The green header is dark, so its small text needs the light colour.
  const subtitleColor = headerBackground === 'newTrees' ? 'contrast' : 'textSubtle'

  return (
    <StyledCard
      $isFinished={isFinished}
      ribbon={isFinished && <CardRibbon variantColor="textDisabled" text={t('Finished')} />}
    >
      <StyledCardInner>
        <StyledCardHeader $isFinished={isFinished} $background={headerBackground}>
          <Flex alignItems="center" justifyContent="space-between">
            <Flex flexDirection="column">
              <Heading color={isFinished ? 'textDisabled' : 'body'} scale="lg">
                {title}
              </Heading>
              <Text color={isFinished ? 'textDisabled' : subtitleColor}>{subtitle}</Text>
            </Flex>
            {image}
          </Flex>
          {description && (
            <Text fontSize="10px" color="textSubtle">
              {description}
            </Text>
          )}
        </StyledCardHeader>
        <CardBody>
          {apr}
          <Flex mt="24px" flexDirection="column">
            {account ? (
              actions
            ) : (
              <>
                <Text mb="10px" textTransform="uppercase" fontSize="12px" color="textSubtle" bold>
                  {t('Start earning')}
                </Text>
                <ConnectWalletButton />
              </>
            )}
          </Flex>
        </CardBody>
        <CardFooter>
          <ExpandableButtonWrapper>
            <Flex alignItems="center">{tag}</Flex>
            <ExpandableLabel expanded={isExpanded} onClick={() => setIsExpanded((prev) => !prev)}>
              {isExpanded ? t('Hide') : t('Details')}
            </ExpandableLabel>
          </ExpandableButtonWrapper>
          {isExpanded && <Details>{details}</Details>}
        </CardFooter>
      </StyledCardInner>
    </StyledCard>
  )
}

export default PoolCard
