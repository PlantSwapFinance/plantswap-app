import type { ReactNode } from 'react'
import type { ContextApi } from 'contexts/Localization/types'
import type { FunctionRow } from 'utils/calls/netlifyFunctions'

export type Translate = ContextApi['t']

/** What the form edits: every column of these tables is a text. */
export type EntityValues = Record<string, string>

/** A saved row. The API leaves out the columns that are empty. */
export type EntityRow<Values extends EntityValues> = FunctionRow<Partial<Values>>

export interface FieldOption {
  value: string
  label: string
}

/** A form field. Labels and messages are translation keys. */
export interface EntityField<Values extends EntityValues> {
  name: keyof Values & string
  label: string
  type?: 'text' | 'password'
  /** Turns the field into a choice between these options, fixed or read from the API. */
  options?: FieldOption[] | (() => Promise<FieldOption[]>)
  /** 'create': an existing row may still lack it, as the ones made for a connected wallet do. */
  required?: boolean | 'create'
  /** Asked when creating only, and never sent by an edit. */
  createOnly?: boolean
  /** Hides the field for some values of the others. A hidden field is saved empty. */
  isVisible?: (values: Values) => boolean
  /** The message to show when a filled value is wrong. */
  validate?: (value: string) => string | undefined
}

/** One table of the dashboard: its form, its rows and the calls behind them. */
export interface AdminEntity<Values extends EntityValues> {
  /** The page under `/dashboard/`, and the page of its creation form with `/create` after it. */
  path: string
  /** The column that holds the id the app gives a new row, next to the database's own. */
  idField: keyof Values & string
  fields: EntityField<Values>[]
  /** Rows side by side from the small breakpoint up. */
  columns: 1 | 2
  text: {
    title: string
    description: string
    create: string
    /** Omitted when rows cannot be edited. */
    edit?: string
    empty: string
  }
  api: {
    readAll: () => Promise<EntityRow<Values>[]>
    create: (values: Values) => Promise<unknown>
    update?: (id: string, values: Partial<Values>) => Promise<unknown>
    remove: (id: string) => Promise<unknown>
  }
  /** Runs once a row is created. Its failure is reported with `message`, the row stays. */
  afterCreate?: { run: (values: Values) => Promise<unknown>; message: string }
  renderRow: (data: Partial<Values>, t: Translate) => ReactNode
}
