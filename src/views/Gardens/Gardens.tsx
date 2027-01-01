import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowForwardIcon, Button, Flex, Heading, Text, useModal } from '@plantswap/uikit'
import FarmList from 'components/FarmList'
import PageHeader from 'components/PageHeader'
import { useTranslation } from 'contexts/Localization'
import ManageFarmsModal from '../Farms/components/ManageFarmsModal'
import FixedTermGardens from './fixedTerm/FixedTermGardens'

/** The pools that stake a single token. They are in the same contract as the farms. */
const Gardens: React.FC = () => {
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
            <img src="/images/garden.svg" alt={t('Gardens')} width={600} height={315} loading="lazy" decoding="async" />
          </Flex>
        </Flex>
      </PageHeader>
      <FixedTermGardens />
      <FarmList isTokenOnly onManage={onManageGardens} />
    </>
  )
}

export default Gardens
