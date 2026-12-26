import React, { useState } from 'react'
import styled from 'styled-components'
import { Button, Flex, Input, Modal, Text } from '@plantswap/uikit'
import { nanoid } from 'nanoid'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { getFieldErrors, getInitialValues, getPayload, getVisibleFields } from '../entities/form'
import type { AdminEntity, EntityRow, EntityValues } from '../entities/types'
import { ChoiceField, LoadedChoiceField } from './ChoiceField'

interface EntityFormProps<Values extends EntityValues> {
  entity: AdminEntity<Values>
  /** The row to edit, or nothing to create one. */
  row?: EntityRow<Values>
  onSaved: () => void
}

/** Creates or edits a row of an entity. */
const EntityForm = <Values extends EntityValues>({ entity, row, onSaved }: EntityFormProps<Values>) => {
  const { t } = useTranslation()
  const { toastError, toastWarning } = useToast()
  const [values, setValues] = useState(() => getInitialValues(entity, row?.data))
  // Errors show for the fields already edited, and for all of them after a first try to save.
  const [touched, setTouched] = useState<Partial<Record<keyof Values, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const isEdit = Boolean(row)
  const errors = getFieldErrors(entity.fields, values, isEdit, t)

  const updateValue = (name: keyof Values, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }))
    setTouched((prev) => ({ ...prev, [name]: true }))
  }

  const create = async () => {
    const payload = getPayload(entity, { ...values, [entity.idField]: nanoid() }, false) as Values
    await entity.api.create(payload)
    entity.afterCreate?.run(payload).catch((error) => {
      console.error(error)
      toastWarning(t(entity.afterCreate.message))
    })
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    if (isSaving || Object.keys(errors).length > 0) return
    setIsSaving(true)
    try {
      await (row ? entity.api.update(row.id, getPayload(entity, values, true)) : create())
    } catch (error) {
      console.error(error)
      toastError(t('Error'), t('Something went wrong'))
      setIsSaving(false)
      return
    }
    onSaved()
  }

  return (
    <Form onSubmit={handleSubmit} noValidate>
      {row && <Input readOnly aria-label="ID" value={values[entity.idField]} />}
      {getVisibleFields(entity.fields, values, isEdit).map(({ name, label, type = 'text', options }) => {
        const error = (submitted || touched[name]) && errors[name]
        const choice = {
          name,
          label: t(label),
          value: values[name],
          onChange: (value: string) => updateValue(name, value),
        }
        return (
          <div key={name}>
            <Text as={options ? 'div' : 'label'} htmlFor={options ? undefined : name} fontSize="18px" mb="8px" bold>
              {t(label)}
            </Text>
            {!options && (
              <Input
                type={type}
                name={name}
                id={name}
                value={values[name]}
                isWarning={Boolean(error)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${name}-error` : undefined}
                autoComplete={type === 'password' ? 'new-password' : 'off'}
                onChange={(event) => updateValue(name, event.target.value)}
              />
            )}
            {Array.isArray(options) && <ChoiceField {...choice} options={options} />}
            {typeof options === 'function' && <LoadedChoiceField {...choice} load={options} />}
            {error && (
              <Text id={`${name}-error`} color="failure" mt="4px">
                {error}
              </Text>
            )}
          </div>
        )
      })}
      <Button type="submit" isLoading={isSaving} disabled={isSaving}>
        {row ? t('Save') : t(entity.text.create)}
      </Button>
    </Form>
  )
}

/** The form in a modal, closed once the row is saved. `onDismiss` comes from `useModal`. */
export const EntityFormModal = <Values extends EntityValues>({
  entity,
  row,
  onSaved,
  onDismiss,
}: EntityFormProps<Values> & { onDismiss?: () => void }) => {
  const { t } = useTranslation()

  return (
    <Modal title={t(row ? entity.text.edit : entity.text.create)} onDismiss={onDismiss}>
      <Flex flexDirection="column" style={{ overflowY: 'auto', maxHeight: '70vh' }}>
        <EntityForm
          entity={entity}
          row={row}
          onSaved={() => {
            onSaved()
            onDismiss()
          }}
        />
      </Flex>
    </Modal>
  )
}

export default EntityForm

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
`
