import React from 'react'
import { CardBody, Flex } from '@plantswap/uikit'
import BannerCard from 'components/BannerCard'
import HarvestCard from './HarvestCard'
import UserDetail from './UserDetail'

const UserBanner = () => {
  return (
    <BannerCard>
      <CardBody p={['16px', null, null, '24px']}>
        <Flex alignItems="center" justifyContent="center" flexDirection={['column', null, null, 'row']}>
          <Flex flex="1" mr={[null, null, null, '64px']}>
            <UserDetail />
          </Flex>
          <Flex flex="1" width={['100%', null, 'auto']}>
            <HarvestCard />
          </Flex>
        </Flex>
      </CardBody>
    </BannerCard>
  )
}

export default UserBanner
