import React from 'react'
import PageHeader from 'components/PageHeader'
import { Heading, Flex } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

const Tree = () => {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader>
        <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
          <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
            <Heading as="h1" scale="xxl" color="secondary" mb="24px">
              {t('Tree Token')}
            </Heading>
            <Heading scale="lg" color="text">
              {t('A planned token for governing the PlantSwap Development Fund')}
            </Heading>
          </Flex>
          <Flex flex="1" height="fit-content" justifyContent="center" alignItems="center" mt={['24px', null, '0']}>
            <img src="/images/TREE.svg" alt="" width={250} height={250} loading="lazy" decoding="async" />
          </Flex>
        </Flex>
      </PageHeader>
    </>
  )
}

export default Tree
