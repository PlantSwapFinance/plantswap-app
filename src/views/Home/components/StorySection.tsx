import React from 'react'
import styled from 'styled-components'
import { Link as RouterLink } from 'react-router-dom'
import { Flex, Heading, Link, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { JOURNEY_LINK_CLASS, JOURNEY_ON, JOURNEY_SIZED, JourneyScrim } from '../scene/journeyStyles'
import { reveal } from './reveal'

const Steps = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 24px;

  ${({ theme }) => theme.mediaQueries.md} {
    grid-template-columns: repeat(3, 1fr);
    /* Room for the heading, which belongs to the first step but stands over all three. */
    padding-top: 80px;
  }

  /* One step per screen, each beside its part of the scene. */
  ${JOURNEY_SIZED} {
    display: block;
    padding-top: 0;
  }
`

const Step = styled.li`
  ${JOURNEY_SIZED} {
    display: flex;
    align-items: center;
    min-height: 92vh;
  }
`

const StepText = styled(JourneyScrim)`
  ${reveal}
  position: relative;

  ${JOURNEY_SIZED} {
    width: 44%;
    max-width: 480px;
  }
`

const Picture = styled.img`
  display: block;
  width: 72px;
  height: 72px;
  margin-bottom: 16px;
  object-fit: contain;

  /* The scene shows the same thing, large. */
  ${JOURNEY_ON} {
    display: none;
  }
`

const Title = styled(Heading)`
  margin-bottom: 32px;

  ${({ theme }) => theme.mediaQueries.md} {
    position: absolute;
    bottom: 100%;
    white-space: nowrap;
  }

  ${JOURNEY_SIZED} {
    position: static;
    margin-bottom: 40px;
    white-space: normal;
  }
`

interface StoryLink {
  to: string
  text: string
}

interface StoryStep {
  id: string
  picture: string
  title: string
  body: string
  links: StoryLink[]
}

const STEPS: StoryStep[] = [
  {
    id: 'swap',
    picture: '/images/tokens/PLANT.png',
    title: 'Swap it',
    body: 'Trade BNB or another BEP-20 token for PLANT. Swaps go through PancakeSwap V2 pairs, and PlantSwap adds no fee of its own.',
    links: [{ to: '/swap', text: 'Swap tokens' }],
  },
  {
    id: 'plant',
    picture: '/images/home/plantswap/plant@2x.png',
    title: 'Plant it',
    body: 'Stake PLANT on its own in a garden. Or pair it with BNB, and stake the LP tokens in a farm.',
    links: [
      { to: '/gardens', text: 'See the gardens' },
      { to: '/farms', text: 'See the farms' },
    ],
  },
  {
    id: 'share',
    picture: '/images/TREE.svg',
    title: 'Share it',
    body: 'Farming rewards create new PLANT for the Development Fund too, and some gardens add their deposit fees. The fund pays for trees, burns PLANT and keeps the project running.',
    links: [{ to: '/developmentfund', text: 'Follow the fund' }],
  },
]

/** What happens to one coin on PlantSwap. With the journey on, the scene plays it beside the text. */
const StorySection: React.FC = () => {
  const { t } = useTranslation()
  const heading = (
    <Title as="h2" scale="xl" color="secondary">
      {t('From a swap to a tree')}
    </Title>
  )

  return (
    <Steps aria-label={t('From a swap to a tree')}>
      {STEPS.map(({ id, picture, title, body, links }, i) => (
        <Step key={id}>
          <StepText>
            {i === 0 && heading}
            <Picture src={picture} alt="" loading="lazy" width={72} height={72} />
            <Heading as="h3" scale="lg" mb="16px">
              {t(title)}
            </Heading>
            <Text mb="16px">{t(body)}</Text>
            <Flex style={{ gap: 24 }}>
              {links.map(({ to, text }) => (
                <Link key={to} className={JOURNEY_LINK_CLASS} as={RouterLink} to={to}>
                  {t(text)}
                </Link>
              ))}
            </Flex>
          </StepText>
        </Step>
      ))}
    </Steps>
  )
}

export default StorySection
