import React from 'react'
import styled from 'styled-components'
import { Link as RouterLink } from 'react-router-dom'
import { Flex, Text, Heading, Link } from '@plantswap/uikit'
import { JOURNEY_LINK_CLASS, JOURNEY_ON, JourneyScrim } from '../scene/journeyStyles'

const Grid = styled.div`
  display: grid;
  grid-gap: 8px;
  margin-top: 24px;
  grid-template-columns: repeat(2, auto);

  ${({ theme }) => theme.mediaQueries.sm} {
    grid-gap: 16px;
  }

  ${({ theme }) => theme.mediaQueries.md} {
    grid-gap: 32px;
    grid-template-columns: repeat(4, auto);
  }

  /* Leaves the right half of the page to the scene. */
  ${JOURNEY_ON} {
    grid-template-columns: minmax(0, 46%);
  }
`

const AllocationList = styled.ul`
  list-style: none;
  margin: 0 0 24px;
  padding: 0;
`

const DevelopmentFund = () => {
  return (
    <Grid>
      <JourneyScrim as={Flex} flexDirection="column" mb="32px">
        <Heading as="h2" size="xl" mb="32px">
          The PlantSwap Development Fund will help plant trees and other environmental causes
        </Heading>
        <Text mb="24px">
          Some pools will have deposit fees as well as some of the transactions with the Master Gardener smart contract
          results in PLANT being created and sent to the Development Fund address. What will we do with the fund?
        </Text>
        <AllocationList>
          <Text as="li">
            45%<span aria-hidden="true">🌲</span> will go to plant trees <span aria-hidden="true">🌲</span>
          </Text>
          <Text as="li">
            45%<span aria-hidden="true">🔥</span> will be burned to lower the total supply{' '}
            <span aria-hidden="true">🔥</span>
          </Text>
          <Text as="li">
            10%<span aria-hidden="true">💸</span> will be kept in treasury to cover operating expenses{' '}
            <span aria-hidden="true">💸</span>
          </Text>
        </AllocationList>
        <Text>Community governance chooses the organizations and causes to support</Text>
        <Text>
          PlantSwap governance is live on Snapshot. PLANT holders vote on which causes to support, what goals to focus
          on, and how the economic incentives of this ecosystem are set.
        </Text>
        <Link className={JOURNEY_LINK_CLASS} as={RouterLink} to="/vote" mt="8px">
          Vote on proposals
        </Link>
      </JourneyScrim>
    </Grid>
  )
}

export default DevelopmentFund
