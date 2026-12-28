import React from 'react'
import { Flex, Heading, useModal } from '@plantswap/uikit'
import FarmList from 'components/FarmList'
import PageHeader from 'components/PageHeader'
import { useTranslation } from 'contexts/Localization'
import ManageFarmsModal from './components/ManageFarmsModal'

/** The pools that stake the LP token of a pair. */
const Farms: React.FC = () => {
  const { t } = useTranslation()
  const [onManageFarms] = useModal(<ManageFarmsModal tokenMode={false} />)

  return (
    <>
      <PageHeader>
        <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
          <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
            <Heading as="h1" scale="xxl" color="secondary" mb="24px">
              {t('Farms')}
            </Heading>
            <Heading scale="lg" color="text">
              {t("Stake PLANT LP's token to earn new tokens.")}
              <br />
              {t('You can unstake at any time.')}
              <br />
              {t('Rewards are calculated per block.')}
            </Heading>
          </Flex>
          <Flex flex="1" height="fit-content" justifyContent="center" alignItems="center" mt={['24px', null, '0']}>
            <img src="/images/farms.svg" alt={t('Farms')} width={600} height={315} loading="lazy" decoding="async" />
          </Flex>
        </Flex>
      </PageHeader>
      <FarmList isTokenOnly={false} onManage={onManageFarms} />
    </>
  )
}

export default Farms
