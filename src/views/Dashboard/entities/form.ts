import { AdminEntity, EntityField, EntityValues, Translate } from './types'

/** The values the form starts from: the row's, or blanks for a new one. */
export const getInitialValues = <Values extends EntityValues>(
  { idField, fields }: Pick<AdminEntity<Values>, 'idField' | 'fields'>,
  data?: Partial<Values>,
): Values =>
  Object.fromEntries([idField, ...fields.map(({ name }) => name)].map((name) => [name, data?.[name] ?? ''])) as Values

export const getVisibleFields = <Values extends EntityValues>(
  fields: EntityField<Values>[],
  values: Values,
  isEdit: boolean,
) => fields.filter((field) => !(isEdit && field.createOnly) && (!field.isVisible || field.isVisible(values)))

/** One message per field that cannot be saved as it is. */
export const getFieldErrors = <Values extends EntityValues>(
  fields: EntityField<Values>[],
  values: Values,
  isEdit: boolean,
  t: Translate,
): Partial<Record<keyof Values, string>> => {
  const errors: Partial<Record<keyof Values, string>> = {}
  getVisibleFields(fields, values, isEdit).forEach(({ name, label, required, validate }) => {
    const value = values[name]
    if (!value) {
      if (required === true || (required === 'create' && !isEdit)) {
        errors[name] = t('%field% is required', { field: t(label) })
      }
      return
    }
    const message = validate?.(value)
    if (message) errors[name] = t(message)
  })
  return errors
}

/** The values to save. Fields hidden by another one are blanked, so a choice the user went back on is not kept. */
export const getPayload = <Values extends EntityValues>(
  { idField, fields }: Pick<AdminEntity<Values>, 'idField' | 'fields'>,
  values: Values,
  isEdit: boolean,
): Partial<Values> => {
  const visible = new Set(getVisibleFields(fields, values, isEdit).map(({ name }) => name))
  const saved = fields.filter((field) => !(isEdit && field.createOnly))
  return Object.fromEntries([
    [idField, values[idField]],
    ...saved.map(({ name }) => [name, visible.has(name) ? values[name] : '']),
  ]) as Partial<Values>
}

/** Rows with `query` in one of the columns the dashboard shows. Passwords are never searched. */
export const searchRows = <Values extends EntityValues, Row extends { data: Partial<Values> }>(
  { idField, fields }: Pick<AdminEntity<Values>, 'idField' | 'fields'>,
  rows: Row[],
  query: string,
): Row[] => {
  const needle = query.trim().toLowerCase()
  if (!needle) return rows
  const names = [idField, ...fields.filter((field) => field.type !== 'password').map(({ name }) => name)]
  return rows.filter(({ data }) => names.some((name) => data[name]?.toLowerCase().includes(needle)))
}
