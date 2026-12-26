import React, { useEffect, useState } from 'react'
import styled from 'styled-components'
import BigNumber from 'bignumber.js'
import { useMatchBreakpoints } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useDelayedUnmount from 'hooks/useDelayedUnmount'
import { hasStake } from '../helpers'
import { FarmWithStakedValue } from '../types'
import ActionPanel from './ActionPanel'
import { AprCell, DetailsCell, EarnedCell, LiquidityCell, MultiplierCell, NameCell } from './cells'

const COLUMN_COUNT = 6

export interface RowProps {
  farm: FarmWithStakedValue
  plantPrice: BigNumber
  isLive: boolean
  userDataReady: boolean
}

const CellInner = styled.div`
  padding: 24px 0px;
  display: flex;
  width: 100%;
  align-items: center;
  padding-right: 8px;

  ${({ theme }) => theme.mediaQueries.xl} {
    padding-right: 32px;
  }
`

const Label = styled.div`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.textSubtle};
  text-align: left;
`

const CellContent = styled.div`
  min-height: 24px;
  display: flex;
  align-items: center;
`

const StyledTr = styled.tr`
  cursor: pointer;
  border-bottom: 2px solid ${({ theme }) => theme.colors.cardBorder};
`

// On phones the first cell holds a small grid of its own: the name, then the earnings next to the APR.
const MobileRow = styled.div`
  display: table-row;
`

const MobileCell = styled.div`
  display: table-cell;
  vertical-align: middle;
`

const Labelled: React.FC<React.PropsWithChildren<{ label?: string }>> = ({ label, children }) => (
  <div>
    {label && <Label>{label}</Label>}
    <CellContent>{children}</CellContent>
  </div>
)

const Cell: React.FC<React.PropsWithChildren<{ label?: string }>> = ({ label, children }) => (
  <td>
    <CellInner>
      <Labelled label={label}>{children}</Labelled>
    </CellInner>
  </td>
)

const Row: React.FC<RowProps> = ({ farm, plantPrice, isLive, userDataReady }) => {
  const { t } = useTranslation()
  const { isXl, isXs } = useMatchBreakpoints()
  const isStaked = hasStake(farm)
  const [expanded, setExpanded] = useState(isStaked)
  const shouldRenderPanel = useDelayedUnmount(expanded, 300)

  // Opens the farms the wallet is in once its stakes have loaded.
  useEffect(() => {
    setExpanded(isStaked)
  }, [isStaked])

  return (
    <>
      <StyledTr onClick={() => setExpanded(!expanded)}>
        {isXs ? (
          <td>
            <MobileRow>
              <MobileCell style={{ paddingTop: 24 }}>
                <NameCell farm={farm} />
              </MobileCell>
            </MobileRow>
            <MobileRow>
              <MobileCell style={{ padding: '16px 0 24px 16px' }}>
                <Labelled label={t('Earned')}>
                  <EarnedCell farm={farm} userDataReady={userDataReady} />
                </Labelled>
              </MobileCell>
              <MobileCell style={{ padding: '16px 0 24px' }}>
                <Labelled label={t('APR')}>
                  <AprCell farm={farm} plantPrice={plantPrice} hideButton />
                </Labelled>
              </MobileCell>
            </MobileRow>
          </td>
        ) : (
          <>
            <Cell>
              <NameCell farm={farm} />
            </Cell>
            <Cell label={t('Earned')}>
              <EarnedCell farm={farm} userDataReady={userDataReady} />
            </Cell>
            <Cell label={t('APR')}>
              <AprCell farm={farm} plantPrice={plantPrice} hideButton={!isXl} />
            </Cell>
            {isXl && (
              <>
                <Cell label={t('Liquidity')}>
                  <LiquidityCell farm={farm} />
                </Cell>
                <Cell label={t('Multiplier')}>
                  <MultiplierCell farm={farm} />
                </Cell>
              </>
            )}
          </>
        )}
        <Cell>
          <DetailsCell expanded={expanded} />
        </Cell>
      </StyledTr>
      {shouldRenderPanel && (
        <tr>
          <td colSpan={COLUMN_COUNT}>
            <ActionPanel
              farm={farm}
              plantPrice={plantPrice}
              isLive={isLive}
              userDataReady={userDataReady}
              expanded={expanded}
            />
          </td>
        </tr>
      )}
    </>
  )
}

export default Row
