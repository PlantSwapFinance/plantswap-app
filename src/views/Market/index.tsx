import React from 'react'
import styled from 'styled-components'
import { Heading, EndPage } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import TitledPage from 'components/TitledPage'
import NftList from './components/NftList'

const StyledHero = styled.div`
  border-bottom: 2px solid ${({ theme }) => theme.colors.textSubtle};
  margin-bottom: 24px;
  padding-bottom: 32px;
`

const Market = () => {
  const { t } = useTranslation()

  return (
    <TitledPage
      frame={StyledHero}
      title={
        <Heading as="h1" scale="xxl" color="secondary">
          {t('Plantswap Market')}
        </Heading>
      }
    >
      <NftList />
      <EndPage />
    </TitledPage>
  )
}

export default Market
