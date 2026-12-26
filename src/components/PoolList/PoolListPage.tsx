import React, { Fragment } from 'react'
import styled from 'styled-components'
import { EndPage, Flex, Heading, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import FarmView from 'components/FarmView/FarmView'
import { FarmStat, FarmViewItem } from 'components/FarmView/types'
import FlexLayout from 'components/Layout/Flex'
import Page from 'components/Layout/Page'
import Loading from 'components/Loading'
import PageHeader from 'components/PageHeader'
import SearchInput from 'components/SearchInput'
import Select, { OptionProps } from 'components/Select/Select'
import { ViewMode } from 'components/ToggleView'
import PoolListTabs from './PoolListTabs'
import PoolTable from './PoolTable'
import { PoolList } from './usePoolList'

const CardLayout = styled(FlexLayout)`
  justify-content: center;
`

const PoolControls = styled.div`
  display: flex;
  width: 100%;
  align-items: center;
  position: relative;

  justify-content: space-between;
  flex-direction: column;
  margin-bottom: 32px;

  ${({ theme }) => theme.mediaQueries.sm} {
    flex-direction: row;
    flex-wrap: wrap;
    padding: 16px 32px;
    margin-bottom: 0;
  }
`

const FilterContainer = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  padding: 8px 0px;

  ${({ theme }) => theme.mediaQueries.sm} {
    width: auto;
    padding: 0;
  }
`

const ControlStretch = styled(Flex)`
  > div {
    flex: 1;
  }
`

interface PoolListHeaderProps {
  title: string
  /** One line each. */
  description: string[]
  /** What stands beside the text: a picture, or a link to the guide. */
  children: React.ReactNode
  wide?: React.ComponentProps<typeof PageHeader>['wide']
}

export const PoolListHeader: React.FC<PoolListHeaderProps> = ({ title, description, children, wide }) => (
  <PageHeader wide={wide}>
    <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
      <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
        <Heading as="h1" scale="xxl" color="secondary" mb="24px">
          {title}
        </Heading>
        <Heading scale="md" color="text">
          {description.map((line, index) => (
            <Fragment key={line}>
              {index > 0 && <br />}
              {line}
            </Fragment>
          ))}
        </Heading>
      </Flex>
      <Flex flex="1" height="fit-content" justifyContent="center" alignItems="center" mt={['24px', null, '0']}>
        {children}
      </Flex>
    </Flex>
  </PageHeader>
)

interface PoolListPageProps<T extends { isFinished?: boolean }> {
  header: React.ReactNode
  list: PoolList<T>
  getId: (pool: T) => number
  renderCard: (pool: T) => React.ReactNode
  renderRow: (pool: T) => React.ReactNode
  /** Only called while the 3D view is on show. */
  getFarmView: (pools: T[]) => { items: FarmViewItem[]; stats: FarmStat[] }
  /** The wallet's stakes are still being read. */
  isLoadingStakes: boolean
  searchPlaceholder: string
  /** Shown above the finished pools. */
  finishedNotice: string
  /** Sort options only this page has. */
  extraSortOptions?: OptionProps[]
  /** A button after the search box. */
  action?: React.ReactNode
  /** Shown above the list. */
  notice?: React.ReactNode
}

/** A page that lists pools as cards, as a table or in 3D, with its filters. See `usePoolList` for the state. */
const PoolListPage = <T extends { isFinished?: boolean }>({
  header,
  list,
  getId,
  renderCard,
  renderRow,
  getFarmView,
  isLoadingStakes,
  searchPlaceholder,
  finishedNotice,
  extraSortOptions = [],
  action,
  notice,
}: PoolListPageProps<T>) => {
  const { t } = useTranslation()
  const { visiblePools } = list

  const renderPools = () => {
    if (list.viewMode === ViewMode.FARM) {
      return (
        <FarmView
          {...getFarmView(visiblePools)}
          renderPanel={(id) => {
            const pool = visiblePools.find((candidate) => getId(candidate) === id)
            return pool ? renderCard(pool) : null
          }}
          onUnavailable={list.markFarmViewUnavailable}
        />
      )
    }

    const isTable = list.viewMode === ViewMode.TABLE
    const pools = visiblePools.map((pool) => (
      <Fragment key={getId(pool)}>{isTable ? renderRow(pool) : renderCard(pool)}</Fragment>
    ))
    return isTable ? <PoolTable>{pools}</PoolTable> : <CardLayout>{pools}</CardLayout>
  }

  return (
    <>
      {header}
      <Page>
        <PoolControls>
          <PoolListTabs
            stakedOnly={list.stakedOnly}
            setStakedOnly={list.setStakedOnly}
            hasStakeInFinishedPools={list.hasStakeInFinishedPools}
            viewMode={list.viewMode}
            setViewMode={list.setViewMode}
            farmViewAvailable={list.farmViewAvailable}
          />
          <FilterContainer>
            <div>
              <Text fontSize="12px" bold color="textSubtle" textTransform="uppercase">
                {t('Sort by')}
              </Text>
              <ControlStretch>
                <Select
                  options={[
                    { label: t('Hot'), value: 'hot' },
                    { label: t('APR'), value: 'apr' },
                    { label: t('Earned'), value: 'earned' },
                    { label: t('Total staked'), value: 'totalStaked' },
                    ...extraSortOptions,
                  ]}
                  onChange={(option) => list.setSortOption(option.value)}
                />
              </ControlStretch>
            </div>
            <div style={{ marginLeft: 16 }}>
              <Text fontSize="12px" bold color="textSubtle" textTransform="uppercase">
                {t('Search')}
              </Text>
              <SearchInput onChange={list.handleSearchChange} placeholder={searchPlaceholder} />
            </div>
            {action && (
              <Flex pt="6px" pl="12px">
                {action}
              </Flex>
            )}
          </FilterContainer>
        </PoolControls>
        {notice}
        {list.showFinished && (
          <Text fontSize="20px" color="failure" pb="32px">
            {finishedNotice}
          </Text>
        )}
        {isLoadingStakes && list.stakedOnly && (
          <Flex justifyContent="center" mb="4px">
            <Loading />
          </Flex>
        )}
        {renderPools()}
        <div ref={list.loadMoreRef} />
        <EndPage />
      </Page>
    </>
  )
}

export default PoolListPage
