import React from 'react'
import styled from 'styled-components'
import { Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

const Box = styled.div`
  position: absolute;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  width: max-content;
  max-width: 100%;
  padding: 8px 16px;
  border-radius: 16px;
  background: ${({ theme }) => theme.colors.background};
  box-shadow: ${({ theme }) => theme.card.boxShadow};
  text-align: center;
`

const ScreenReaderOnly = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`

/** Says that the land on screen is nobody's. It describes DEMO_SCENE: keep the two in step. */
const DemoLabel: React.FC = () => {
  const { t } = useTranslation()
  return (
    <Box>
      <Text bold>{t('Example land')}</Text>
      <Text fontSize="14px" color="textSubtle">
        {t('Connect your wallet to see your own stakes grow here.')}
      </Text>
      <ScreenReaderOnly>
        {t(
          'It shows a full-grown plant with two farms, two gardens and a vertical garden around it, most of them with rewards ready to harvest.',
        )}
      </ScreenReaderOnly>
    </Box>
  )
}

export default DemoLabel
