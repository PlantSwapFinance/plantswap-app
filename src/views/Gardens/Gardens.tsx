import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowForwardIcon, Button, Flex, Heading, Text, useModal } from '@plantswap/uikit'
import FarmList from 'components/FarmList'
import PageHeader from 'components/PageHeader'
import { useTranslation } from 'contexts/Localization'
import ManageFarmsModal from '../Farms/components/ManageFarmsModal'

export interface GardensProps {
  /** Lists the pools that stake a single token, which is what a garden is. */
  tokenMode?: boolean
}

/** The pools that stake a single token. They are in the same contract as the farms. */
const Gardens: React.FC<GardensProps> = ({ tokenMode = true }) => {
  const { t } = useTranslation()
  const [onManageGardens] = useModal(<ManageFarmsModal tokenMode />)

  return (
    <>
      <PageHeader>
        <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
          <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
            <Heading as="h1" scale="xxl" color="secondary" mb="24px">
              {t('Garden')}
            </Heading>
            <Heading scale="lg" color="text">
              {t('Stake PLANT to earn new tokens.')}
              <br />
              {t('You can unstake at any time.')}
              <br />
              {t('Rewards are calculated per block.')}
              <br />
              {t('If you still have tokens in ')}
              <Button as={Link} to="/pools" id="garden-v1-link" p="0" variant="text">
                <ArrowForwardIcon color="primary" />
                <Text color="primary" bold fontSize="16px" mr="4px">
                  {t('Garden V1')}
                </Text>
              </Button>
            </Heading>
          </Flex>
          <Flex flex="1" height="fit-content" justifyContent="center" alignItems="center" mt={['24px', null, '0']}>
            <img src="/images/garden.svg" alt="Gardens" width={600} height={315} loading="lazy" decoding="async" />
          </Flex>
        </Flex>
      </PageHeader>
      <FarmList isTokenOnly={tokenMode} onManage={onManageGardens} />
    </>
  )
}

export default Gardens
