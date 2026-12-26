import React, { useCallback, useState } from 'react'
import styled from 'styled-components'
import { Button, Flex, Heading, Modal, PencilIcon, RemoveIcon, Skeleton, Text, useModal } from '@plantswap/uikit'
import SearchInput from 'components/SearchInput'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { searchRows } from '../entities/form'
import type { AdminEntity, EntityRow, EntityValues } from '../entities/types'
import { EntityFormModal } from './EntityForm'
import LoadError from './LoadError'

interface RowProps<Values extends EntityValues> {
  entity: AdminEntity<Values>
  row: EntityRow<Values>
  /** Called once the row was edited or deleted. */
  onChanged: () => void
}

const DeleteModal = <Values extends EntityValues>({
  entity,
  row,
  onChanged,
  onDismiss,
}: RowProps<Values> & { onDismiss?: () => void }) => {
  const { t } = useTranslation()
  const { toastError } = useToast()
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await entity.api.remove(row.id)
      onDismiss()
    } catch (error) {
      console.error(error)
      toastError(t('Error'), t('Something went wrong'))
      setIsDeleting(false)
    }
    // After a failure too: the row may be gone already, deleted from another page.
    onChanged()
  }

  return (
    <Modal title={t('Confirm deletion')} onDismiss={onDismiss}>
      <Flex mb="24px">{entity.renderRow(row.data, t)}</Flex>
      <Flex justifyContent="center" style={{ gap: '8px' }}>
        <Button variant="secondary" onClick={onDismiss}>
          {t('Cancel')}
        </Button>
        <Button variant="danger" isLoading={isDeleting} disabled={isDeleting} onClick={handleDelete}>
          {t('Delete')}
        </Button>
      </Flex>
    </Modal>
  )
}

const Row = <Values extends EntityValues>({ entity, row, onChanged }: RowProps<Values>) => {
  const { t } = useTranslation()
  const [onPresentEdit] = useModal(<EntityFormModal entity={entity} row={row} onSaved={onChanged} />)
  const [onPresentDelete] = useModal(<DeleteModal entity={entity} row={row} onChanged={onChanged} />)

  return (
    <Flex flexWrap="wrap">
      {entity.renderRow(row.data, t)}
      <Flex alignItems="center" style={{ gap: '8px' }}>
        {entity.api.update && (
          <Button
            variant="secondary"
            p={2}
            startIcon={<PencilIcon width="18px" color="textSubtle" mr="4px" />}
            onClick={onPresentEdit}
          >
            {t('Edit')}
          </Button>
        )}
        <Button
          variant="secondary"
          p={2}
          startIcon={<RemoveIcon width="18px" color="failure" mr="4px" />}
          onClick={onPresentDelete}
        >
          <Text color="failure">{t('Delete')}</Text>
        </Button>
      </Flex>
    </Flex>
  )
}

interface EntityListProps<Values extends EntityValues> {
  entity: AdminEntity<Values>
  /** Null until they are loaded. */
  rows: EntityRow<Values>[] | null
  failed: boolean
  reload: () => void
}

/** The rows of an entity, with the buttons that change them. */
const EntityList = <Values extends EntityValues>({ entity, rows, failed, reload }: EntityListProps<Values>) => {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  // Stable, as SearchInput debounces it.
  const handleSearch = useCallback((event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value), [])

  if (!rows) return failed ? <LoadError onRetry={reload} /> : <Skeleton height="160px" />

  const visibleRows = searchRows(entity, rows, query)
  return (
    <>
      {failed && <LoadError onRetry={reload} />}
      {rows.length > 0 && (
        <Flex mb="16px">
          <SearchInput onChange={handleSearch} />
        </Flex>
      )}
      {visibleRows.length === 0 && (
        <Flex alignItems="center" justifyContent="center" style={{ height: '64px' }}>
          <Heading as="h5" scale="md" color="textDisabled">
            {rows.length === 0 ? t(entity.text.empty) : t('No results found.')}
          </Heading>
        </Flex>
      )}
      <Grid $columns={entity.columns}>
        {visibleRows.map((row) => (
          <Row key={row.id} entity={entity} row={row} onChanged={reload} />
        ))}
      </Grid>
    </>
  )
}

export default EntityList

const Grid = styled.div<{ $columns: number }>`
  display: grid;
  grid-gap: 16px;
  grid-template-columns: 1fr;

  ${({ theme }) => theme.mediaQueries.sm} {
    grid-template-columns: repeat(${({ $columns }) => $columns}, 1fr);
  }
`
