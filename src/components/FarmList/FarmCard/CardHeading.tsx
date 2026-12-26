import React from 'react'
import styled from 'styled-components'
import { Tag, Flex, Heading } from '@plantswap/uikit'
import { CommunityTag, CoreTag } from 'components/Tags'
import { Farm } from 'state/types'
import FarmTokenImage from '../FarmTokenImage'
import { getLpLabel } from '../helpers'

const Wrapper = styled(Flex)`
  svg {
    margin-right: 4px;
  }
`

const MultiplierTag = styled(Tag)`
  margin-left: 4px;
`

const CardHeading: React.FC<{ farm: Farm }> = ({ farm }) => (
  <Wrapper justifyContent="space-between" alignItems="center" mb="12px">
    <FarmTokenImage farm={farm} size={64} />
    <Flex flexDirection="column" alignItems="flex-end">
      <Heading mb="4px">{getLpLabel(farm)}</Heading>
      <Flex justifyContent="center">
        {farm.isCommunity ? <CommunityTag /> : <CoreTag />}
        <MultiplierTag variant="secondary">{farm.multiplier}</MultiplierTag>
      </Flex>
    </Flex>
  </Wrapper>
)

export default CardHeading
