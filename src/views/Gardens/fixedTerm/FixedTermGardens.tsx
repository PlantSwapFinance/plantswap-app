import React from 'react'
import styled from 'styled-components'
import { Flex, Heading, Text } from '@plantswap/uikit'
import Container from 'components/Layout/Container'
import Loading from 'components/Loading'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { useBlocksPerYear } from 'state/block/hooks'
import FixedTermGardenCard from './FixedTermGardenCard'
import { getFixedTermApr } from './helpers'
import useFixedTermGardens, { getLiveFixedTermGardens } from './useFixedTermGardens'

const Cards = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  align-items: start;
  gap: 24px;
  margin-top: 24px;
`

const LiveFixedTermGardens: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { data, refresh } = useFixedTermGardens(account)
  const blocksPerYear = useBlocksPerYear()

  return (
    <Container pt="32px">
      <Heading as="h2" scale="xl" color="secondary" mb="8px">
        {t('Fixed term gardens')}
      </Heading>
      <Text>
        {t(
          'Lock PLANT for a fixed term to earn PLANT. Harvest at any time and withdraw once the term is over. Only the term is fixed: the APR changes with the amount staked.',
        )}
      </Text>
      {data ? (
        <Cards>
          {data.gardens.map((garden) => (
            <FixedTermGardenCard
              key={garden.address}
              garden={garden}
              apr={getFixedTermApr({ ...data, ...garden }, blocksPerYear)}
              plantBalance={data.plantBalance}
              onChange={refresh}
            />
          ))}
        </Cards>
      ) : (
        <Flex justifyContent="center" my="24px">
          <Loading />
        </Flex>
      )}
    </Container>
  )
}

/** The gardens that lock PLANT for a term. Shows nothing until one of them is deployed. */
const FixedTermGardens: React.FC = () => (getLiveFixedTermGardens().length > 0 ? <LiveFixedTermGardens /> : null)

export default FixedTermGardens
