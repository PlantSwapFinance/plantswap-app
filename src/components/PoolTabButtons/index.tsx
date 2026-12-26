import React from 'react'
import styled from 'styled-components'
import { useLocation, Link } from 'react-router-dom'
import { ButtonMenu, ButtonMenuItem, NotificationDot } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

interface PoolTabButtonsProps {
  /**
   * Base path that prefixes each tab route (e.g. `/farms`, `/gardens`).
   * The component links to `<basePath>` and `<basePath>/history`.
   */
  basePath: string
  hasStakeInFinishedPools: boolean
}

const PoolTabButtons: React.FC<PoolTabButtonsProps> = ({ basePath, hasStakeInFinishedPools }) => {
  const { pathname } = useLocation()
  const { t } = useTranslation()

  const historyPath = `${basePath}/history`
  // The archived pools have no tab of their own, so none stands out on their page.
  const activeIndex = Math.max([basePath, historyPath, `${basePath}/archived`].indexOf(pathname), 0)

  return (
    <Wrapper>
      <ButtonMenu activeIndex={activeIndex} scale="sm" variant="subtle">
        <ButtonMenuItem as={Link} to={basePath}>
          {t('Live')}
        </ButtonMenuItem>
        <NotificationDot show={hasStakeInFinishedPools}>
          <ButtonMenuItem as={Link} to={historyPath}>
            {t('Finished')}
          </ButtonMenuItem>
        </NotificationDot>
      </ButtonMenu>
    </Wrapper>
  )
}

export default PoolTabButtons

const Wrapper = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;

  a {
    padding-left: 12px;
    padding-right: 12px;
  }

  ${({ theme }) => theme.mediaQueries.sm} {
    margin-left: 16px;
  }
`
