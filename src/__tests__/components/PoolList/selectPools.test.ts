import { PoolListAccessors, PoolListFilters, selectPools } from 'components/PoolList/selectPools'

interface TestPool {
  name: string
  isFinished?: boolean
  staked?: number
  apr?: number
}

const pools: TestPool[] = [
  { name: 'CAKE', staked: 5, apr: 10 },
  { name: 'τBNB', apr: undefined },
  { name: 'PLANT', isFinished: false, staked: 1, apr: 30 },
  { name: 'OLD', isFinished: true, staked: 2 },
  { name: 'OLDER', isFinished: true },
]

const accessors: PoolListAccessors<TestPool> = {
  isStaked: ({ staked }) => staked > 0,
  getSearchText: ({ name }) => name,
  sortValues: { apr: ({ apr }) => apr },
}

const select = (filters: Partial<PoolListFilters> = {}) =>
  selectPools(
    pools,
    { showFinished: false, stakedOnly: false, searchQuery: '', sortOption: 'hot', ...filters },
    accessors,
  ).map(({ name }) => name)

describe('selectPools', () => {
  it('shows the live pools in the order they came in', () => {
    expect(select()).toEqual(['CAKE', 'τBNB', 'PLANT'])
  })

  it('shows the finished pools instead', () => {
    expect(select({ showFinished: true })).toEqual(['OLD', 'OLDER'])
  })

  it('keeps only the pools with a stake', () => {
    expect(select({ stakedOnly: true })).toEqual(['CAKE', 'PLANT'])
    expect(select({ stakedOnly: true, showFinished: true })).toEqual(['OLD'])
  })

  it('searches without regard to case, the Greek letter of some symbols, or spaces around the query', () => {
    expect(select({ searchQuery: ' tbnb ' })).toEqual(['τBNB'])
    expect(select({ searchQuery: 'nothing' })).toEqual([])
  })

  it('sorts highest first, with pools whose value is unknown last', () => {
    expect(select({ sortOption: 'apr' })).toEqual(['PLANT', 'CAKE', 'τBNB'])
  })

  it('leaves the order alone for an option without a value to rank by', () => {
    expect(select({ sortOption: 'nftIdentifier' })).toEqual(['CAKE', 'τBNB', 'PLANT'])
  })
})
