import React from 'react'
import styled from 'styled-components'
import { Heading, EndPage } from '@plantswap/uikit'
import TitledPage from 'components/TitledPage'
import NftList from './NftList'
import { NftVariant } from './selectNfts'

const StyledHero = styled.div`
  border-bottom: 2px solid ${({ theme }) => theme.colors.textSubtle};
  margin-bottom: 24px;
  padding-bottom: 32px;
`

const NftPage: React.FC<{ title: string; variant: NftVariant }> = ({ title, variant }) => (
  <TitledPage
    frame={StyledHero}
    title={
      <Heading as="h1" scale="xxl" color="secondary">
        {title}
      </Heading>
    }
  >
    <NftList variant={variant} />
    <EndPage />
  </TitledPage>
)

export default NftPage
