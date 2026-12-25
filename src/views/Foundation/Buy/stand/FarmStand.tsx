import React, { lazy, useCallback, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import { Button, Text } from '@plantswap/uikit'
import { formatUnits } from 'ethers'
import { EFFECTS_3D } from 'config/constants/effects'
import { useTranslation } from 'contexts/Localization'
import use3DCapability from 'hooks/use3DCapability'
import { useIdle } from 'components/Pond/panel'
import useTheme from 'hooks/useTheme'
import { Scene3DBoundary } from 'components/Scene3D'
import { getPayeeName } from '../payees'
import { ComparisonText, formatPayment } from '../useComparisonText'
import type { PaymentTokenOption, SalePayee } from '../useFixedPriceSale'
import type { SaleComparison } from '../useSaleComparison'
import { addSack, fillCrates, getSackSizes, getTilt, loadPan } from './standModel'
import type { Drag } from './StandScene'

// three.js and the scene stay out of the page's own chunk.
const StandScene = lazy(() => import('./StandScene'))

/** A press that moves further than this is a drag, not a click. */
const CLICK_TOLERANCE_PX = 6

const Panel = styled.section`
  flex: 1 1 440px;
  min-width: 0;
  max-width: 640px;
  overflow: hidden;
  border-radius: 24px;
  background: ${({ theme }) => theme.card.background};
  box-shadow: ${({ theme }) => theme.card.boxShadow};
`

const Stage = styled.div`
  position: relative;
  overflow: hidden;
  aspect-ratio: 6 / 5;
  background: ${({ theme }) =>
    theme.isDark
      ? 'linear-gradient(180deg, #2d221f 0%, #183224 100%)'
      : 'linear-gradient(180deg, #dff3ff 0%, #d9f2cf 100%)'};
  user-select: none;
`

const sceneBoxStyle: React.CSSProperties = { position: 'absolute', inset: 0 }

/** Shown once the scene has put it in its place. */
const Placed = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  visibility: hidden;
`

const Tag = styled(Placed)<{ $best: boolean }>`
  padding: 2px 8px;
  border-radius: 8px;
  background: ${({ $best }) => ($best ? '#2a6f36' : '#fff4dc')};
  color: ${({ $best }) => ($best ? '#ffffff' : '#4a2f1c')};
  box-shadow: 0px 1px 4px rgba(25, 19, 38, 0.3);
  font-size: 12px;
  line-height: 1.25;
  text-align: center;
  white-space: nowrap;
  pointer-events: none;

  strong {
    display: block;
    font-size: 13px;
  }

  @media (max-width: 480px) {
    padding: 1px 6px;
    font-size: 11px;

    strong {
      font-size: 12px;
    }
  }

  &[data-old='true'] {
    opacity: 0.55;
  }
`

const JarLabel = styled(Placed)`
  color: #fff4dc;
  text-shadow:
    0 0 3px #4a2f1c,
    0 0 2px #4a2f1c;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  pointer-events: none;

  @media (max-width: 480px) {
    font-size: 9px;
  }
`

const DropZone = styled(Placed)`
  border: 2px dashed transparent;
  border-radius: 24px;
  pointer-events: none;

  &[data-dragging='true'] {
    border-color: ${({ theme }) => (theme.isDark ? 'rgba(255, 255, 255, 0.5)' : 'rgba(42, 111, 54, 0.5)')};
  }

  &[data-over='true'] {
    border-color: ${({ theme }) => theme.colors.success};
    background: rgba(71, 184, 91, 0.14);
  }
`

/** Lies over a whole crate, so that a sack can be taken from any part of it. */
const CrateButton = styled(Placed).attrs({ as: 'button' })<React.ButtonHTMLAttributes<HTMLButtonElement>>`
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 0 0 3%;
  border: 0;
  border-radius: 12px;
  background: none;
  font-family: inherit;
  cursor: grab;
  touch-action: none;

  span {
    padding: 1px 8px;
    border-radius: 10px;
    background: #fff4dc;
    color: #4a2f1c;
    box-shadow: 0px 1px 4px rgba(25, 19, 38, 0.3);
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
  }

  &:hover:not(:disabled) span {
    background: #ffffff;
  }

  &:active {
    cursor: grabbing;
  }

  &:disabled {
    cursor: not-allowed;

    span {
      opacity: 0.6;
    }
  }

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.colors.secondary};
    outline-offset: 2px;
  }
`

const Notice = styled.div`
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 14px;
  border-radius: 12px;
  background: #4a2f1c;
  color: #fff4dc;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  pointer-events: none;
`

const Body = styled.div`
  padding: 16px;
`

const Head = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 32px;
`

const Split = styled.dl`
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 2px 12px;
  margin: 4px 0 0;

  dd {
    margin: 0;
    text-align: right;
  }
`

/** A purchase that was confirmed during this visit. */
export interface Purchase {
  /** 1 for the first one, and so on. */
  id: number
  cost: number
  paymentSymbol: string
  payees: SalePayee[]
}

export interface FarmStandProps {
  saleSymbol: string
  payment?: PaymentTokenOption
  payees?: SalePayee[]
  /** What the sale has left. `undefined` until it is read. */
  stock?: number
  /** The most this buyer can take. */
  limit: number
  /** The amount in the form, as typed. */
  amount: string
  onAmountChange: (amount: string) => void
  comparison: SaleComparison
  text: ComparisonText
  cost: bigint | null
  purchase: Purchase | null
  /** The amount cannot be changed: the sale is closed, or a transaction is pending. */
  locked: boolean
}

const StandPanel: React.FC<FarmStandProps & { onFail: () => void }> = ({
  saleSymbol,
  payment,
  payees,
  stock,
  limit,
  amount,
  onAmountChange,
  comparison,
  text,
  cost,
  purchase,
  locked,
  onFail,
}) => {
  const { t } = useTranslation()
  const { isDark } = useTheme()
  const idle = useIdle()

  const elements = useRef(new Map<string, HTMLElement>())
  const zone = useRef<HTMLElement | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const press = useRef<{ id: number; x: number; y: number; dragged: boolean } | null>(null)
  const wake = useRef<(() => void) | null>(null)
  /** What the last sack did, when that is not obvious. */
  const [capped, setCapped] = useState(false)

  const { status, result, marketCost } = comparison
  // A closed stand has nothing to weigh, and an amount that cannot be bought stays in the crates.
  const weighed = status === 'closed' || status === 'blocked' ? 0 : Math.max(Number(amount) || 0, 0)
  const sizes = useMemo(() => getSackSizes(stock ?? 0), [stock])
  const crates = useMemo(() => fillCrates(Math.max((stock ?? 0) - weighed, 0), sizes), [stock, weighed, sizes])
  const sacks = useMemo(() => loadPan(weighed, sizes), [weighed, sizes])
  const paidPayees = purchase?.payees ?? payees
  const shareKey = (paidPayees ?? []).map(({ bps }) => bps).join()
  const shares = useMemo(() => (shareKey ? shareKey.split(',').map(Number) : []), [shareKey])

  const formatSale = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 })
  const formatCost = (raw: bigint | null | undefined) =>
    raw !== null && raw !== undefined && payment
      ? `${formatPayment(Number(formatUnits(raw, payment.decimals)))} ${payment.symbol}`
      : '-'

  const add = (kind: number) => {
    const next = addSack(amount, sizes[kind], limit)
    setCapped(next.capped)
    onAmountChange(next.amount)
  }

  const register = useCallback(
    (id: string) => (element: HTMLElement | null) => {
      if (element) {
        elements.current.set(id, element)
        // A label that joins later is put in its place too.
        wake.current?.()
      } else elements.current.delete(id)
    },
    [],
  )
  // One stable callback per element, or React would take each of them out and in again with every render.
  const refs = useMemo(
    () => ({
      zone: (element: HTMLElement | null) => {
        zone.current = element
        register('zone')(element)
      },
      pans: [0, 1].map((i) => register(`pan-${i}`)),
      crates: [0, 1, 2].map((i) => register(`crate-${i}`)),
      jars: shares.map((_, i) => register(`jar-${i}`)),
    }),
    [register, shares],
  )

  const isOverScale = ({ clientX, clientY }: React.PointerEvent): boolean => {
    const box = zone.current?.getBoundingClientRect()
    return Boolean(box && clientX > box.left && clientX < box.right && clientY > box.top && clientY < box.bottom)
  }

  const markZone = (dragging: boolean, over: boolean) => {
    if (!zone.current) return
    zone.current.dataset.dragging = String(dragging)
    zone.current.dataset.over = String(over)
  }

  const endDrag = () => {
    drag.current = null
    markZone(false, false)
    wake.current?.()
  }

  const getDragHandlers = (kind: number) => ({
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || press.current) return
      press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      const { current } = press
      const box = stage.current?.getBoundingClientRect()
      if (!current || !box || event.pointerId !== current.id) return
      if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > CLICK_TOLERANCE_PX) current.dragged = true
      if (!current.dragged) return
      drag.current = {
        kind,
        x: ((event.clientX - box.left) / box.width) * 2 - 1,
        y: 1 - ((event.clientY - box.top) / box.height) * 2,
      }
      markZone(true, isOverScale(event))
      wake.current?.()
    },
    onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerId !== press.current?.id) return
      if (press.current.dragged && isOverScale(event)) add(kind)
      endDrag()
      // The click that follows a drag must not add a second sack.
      const { dragged } = press.current
      press.current = null
      if (dragged) {
        const button = event.currentTarget
        button.dataset.dragged = 'true'
        window.setTimeout(() => delete button.dataset.dragged)
      }
    },
    onPointerCancel: () => {
      press.current = null
      endDrag()
    },
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if (!event.currentTarget.dataset.dragged) add(kind)
    },
  })

  let notice = ''
  if (status === 'closed') notice = t('Closed')
  else if (status === 'updating') notice = t('Updating…')
  else if (status === 'unavailable') notice = t('No market quote')

  const isWeighing = weighed > 0

  return (
    <Panel aria-label={t('The farm stand')}>
      <Stage ref={stage}>
        {idle && (
          <Scene3DBoundary fallback={null} style={sceneBoxStyle} onFail={onFail}>
            <StandScene
              crates={crates}
              sacks={sacks}
              tilt={getTilt(comparison)}
              hold={status === 'updating'}
              shares={shares}
              purchase={purchase?.id ?? 0}
              isDark={isDark}
              elements={elements}
              drag={drag}
              wake={wake}
            />
          </Scene3DBoundary>
        )}
        <DropZone ref={refs.zone} aria-hidden="true" />
        {isWeighing && (
          <>
            <Tag
              ref={refs.pans[0]}
              $best={result?.winner === 'sale'}
              data-old={status === 'updating'}
              data-testid="pan-sale"
            >
              {t('Here')} <strong>{formatCost(cost)}</strong>
            </Tag>
            <Tag
              ref={refs.pans[1]}
              $best={result?.winner === 'market'}
              data-old={status === 'updating'}
              data-testid="pan-market"
            >
              {t('Market')} <strong>{status === 'unavailable' ? '-' : formatCost(marketCost)}</strong>
            </Tag>
          </>
        )}
        {shares.map((bps, i) => (
          <JarLabel key={i} ref={refs.jars[i]} aria-hidden="true">
            {`${bps / 100}%`}
          </JarLabel>
        ))}
        {stock !== undefined &&
          sizes.map((size, kind) => (
            <CrateButton
              key={kind}
              ref={refs.crates[kind]}
              type="button"
              disabled={locked || limit <= 0}
              aria-label={t('Add a sack of %amount% %symbol%', { amount: formatSale(size), symbol: saleSymbol })}
              {...getDragHandlers(kind)}
            >
              <span>+{formatSale(size)}</span>
            </CrateButton>
          ))}
        {notice && <Notice>{notice}</Notice>}
      </Stage>
      <Body>
        <Head>
          <Text as="h2" bold>
            {t('The farm stand')}
          </Text>
          {Number(amount) > 0 && !locked && (
            <Button
              scale="xs"
              variant="secondary"
              onClick={() => {
                setCapped(false)
                onAmountChange('')
              }}
            >
              {t('Empty the scale')}
            </Button>
          )}
        </Head>
        <Text fontSize="14px" mt="4px" data-testid="stand-verdict">
          {text.verdict || text.deal}
        </Text>
        {stock !== undefined && (
          <Text fontSize="14px" color="textSubtle" mt="4px">
            {isWeighing
              ? t('%stock% %symbol% in stock, %amount% of them on each pan.', {
                  stock: formatSale(stock),
                  amount: formatSale(weighed),
                  symbol: saleSymbol,
                })
              : t('%stock% %symbol% in stock, all in the crates.', { stock: formatSale(stock), symbol: saleSymbol })}
          </Text>
        )}
        <Text fontSize="14px" color="textSubtle" mt="4px" aria-live="polite">
          {capped ? t('That is the most you can buy here.') : ''}
        </Text>
        {purchase ? (
          <div role="status">
            <Text fontSize="14px" mt="8px">
              {t('Your %amount% went into the jars:', {
                amount: `${formatPayment(purchase.cost)} ${purchase.paymentSymbol}`,
              })}
            </Text>
            <Split>
              {purchase.payees.map(({ account, bps }) => (
                <React.Fragment key={account}>
                  <Text as="dt" fontSize="14px" color="textSubtle">
                    {getPayeeName(account, t)}
                  </Text>
                  <Text as="dd" fontSize="14px">
                    {`${formatPayment((purchase.cost * bps) / 10000)} ${purchase.paymentSymbol}`}
                  </Text>
                </React.Fragment>
              ))}
            </Split>
          </div>
        ) : status === 'closed' ? null : (
          <Text fontSize="12px" color="textSubtle" mt="8px">
            {t(
              'Both pans hold the same amount, and the lower one is the better deal. Drag a sack onto the scale, press a crate, or type an amount in the form. The jars show how a payment is shared.',
            )}
          </Text>
        )}
      </Body>
    </Panel>
  )
}

/** Without 3D the page is the form alone. */
const FarmStand: React.FC<FarmStandProps> = (props) => {
  const capability = use3DCapability()
  const [failed, setFailed] = useState(false)
  const onFail = useCallback(() => setFailed(true), [])

  return !EFFECTS_3D.stand || capability === 'off' || failed ? null : <StandPanel {...props} onFail={onFail} />
}

export default FarmStand
