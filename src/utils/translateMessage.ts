import type { ContextApi, ContextData } from 'contexts/Localization/types'
import { MESSAGE_TEMPLATES } from 'config/localization/messages'

const PLACEHOLDER = /%(\w+)%/

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Token names can hold a space ("PLANT-BNB LP"), so an amount is told from one by its first character.
const toGroup = (name: string) => (/^(amount|plant|pid|points|fee)/.test(name) ? '[<~\\d]\\S*' : '.+?')

// `split` with a capturing group returns the fixed text at even positions and the names at odd ones.
const toPattern = (template: string) =>
  template
    .split(PLACEHOLDER)
    .map((part, index) => (index % 2 === 0 ? escapeRegExp(part) : `(?<${part}>${toGroup(part)})`))
    .join('')

const MATCHERS = MESSAGE_TEMPLATES.map((template) => ({
  template,
  pattern: new RegExp(`^${toPattern(template)}$`, 's'),
}))

/** Translates a text the app built in English. One that matches no template is looked up as it is. */
const translateMessage = (t: ContextApi['t'], message: string): string => {
  for (const { template, pattern } of MATCHERS) {
    const match = pattern.exec(message)
    if (match) return t(template, { ...match.groups } as ContextData)
  }
  return t(message)
}

export default translateMessage
