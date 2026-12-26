import { useState } from 'react'
import styled from 'styled-components'

export type Sort<Key extends string> = { key: Key; direction: 'asc' | 'desc' }

/** A table's sort state. `onSort` flips the direction of the current column, or opens another in its first direction. */
export const useSort = <Key extends string>(
  initial: Sort<Key>,
  firstDirection: (key: Key) => Sort<Key>['direction'] = () => 'asc',
) => {
  const [sort, setSort] = useState(initial)
  const onSort = (key: Key) =>
    setSort((prev) => {
      if (prev.key !== key) return { key, direction: firstDirection(key) }
      return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
    })
  return { sort, onSort }
}

const SortButton = styled.button`
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font: inherit;
  text-transform: inherit;
  color: inherit;
  white-space: nowrap;
`

const SortableHeader = <Key extends string>({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string
  sortKey: Key
  sort: Sort<Key>
  onSort: (key: Key) => void
}) => {
  const direction = sort.key === sortKey ? sort.direction : undefined
  const arrow = direction === 'asc' ? '▲' : direction === 'desc' ? '▼' : '↕'

  return (
    <th scope="col" aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : undefined}>
      <SortButton type="button" onClick={() => onSort(sortKey)}>
        {label} <span aria-hidden="true">{arrow}</span>
      </SortButton>
    </th>
  )
}

export default SortableHeader
