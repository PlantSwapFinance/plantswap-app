import React, { useRef } from 'react'
import styled from 'styled-components'
import { Button, ChevronUpIcon } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { NftItemProps } from '../selectNfts'
import NftRow from './NftRow'

const Container = styled.div`
  filter: ${({ theme }) => theme.card.dropShadow};
  width: 100%;
  background: ${({ theme }) => theme.card.background};
  border-radius: 16px;
  margin: 16px 0px;
`

const StyledTable = styled.table`
  border-collapse: collapse;
  width: 100%;

  td {
    font-size: 16px;
    vertical-align: middle;
  }
`

const ScrollButtonContainer = styled.div`
  display: flex;
  justify-content: center;
  padding: 5px 0;
`

const NftTable: React.FC<{ items: NftItemProps[] }> = ({ items }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const { t } = useTranslation()

  return (
    <Container ref={containerRef}>
      <StyledTable>
        <tbody>
          {items.map((item) => (
            <NftRow key={item.nft.identifier} {...item} />
          ))}
        </tbody>
      </StyledTable>
      <ScrollButtonContainer>
        <Button variant="text" onClick={() => containerRef.current.scrollIntoView({ behavior: 'smooth' })}>
          {t('To Top')}
          <ChevronUpIcon color="primary" />
        </Button>
      </ScrollButtonContainer>
    </Container>
  )
}

export default NftTable
