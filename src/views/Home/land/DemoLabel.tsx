import React from 'react'
import styled from 'styled-components'
import { Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { formatBurned, getNextStageBurn } from './protocolGrowth'

const Box = styled.div`
  position: absolute;
  left: 50%;
  /* Lower than the picture's box, so it does not cover the crops in front. */
  bottom: -24px;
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
const DemoLabel: React.FC<{ burned: number | undefined }> = ({ burned }) => {
  const { t } = useTranslation()
  const next = burned === undefined ? undefined : getNextStageBurn(burned)
  return (
    <Box>
      <Text bold>{t('Example land')}</Text>
      <Text fontSize="14px" color="textSubtle">
        {t('Connect your wallet to see your own stakes grow here.')}
      </Text>
      {burned !== undefined && (
        <Text fontSize="14px" color="textSubtle">
          {t('The plant in the middle is ours: grown by %amount% PLANT burned.', { amount: formatBurned(burned) })}
          {next !== undefined && ` ${t('New leaves at %amount%.', { amount: formatBurned(next) })}`}
        </Text>
      )}
      <ScreenReaderOnly>
        {t(
          'Around the plant are two farms, two gardens and a vertical garden, most of them with rewards ready to harvest.',
        )}
      </ScreenReaderOnly>
    </Box>
  )
}

export default DemoLabel
