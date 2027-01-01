import fs from 'fs'
import Path from 'path'
import campaigns from 'config/constants/campaigns'
import {
  DOCUMENTATION_INTRO,
  DOCUMENTATION_SECTIONS,
  DOCUMENTATION_TITLE,
  NETWORK_SETTINGS,
  NETWORK_SETUP,
} from 'config/constants/documentation'
import { PROJECT_FAQ } from 'config/constants/faq'
import fixedTermGardens from 'config/constants/fixedTermGardens'
import { FUND_SOURCE, FUND_SPLIT, FUND_SPLIT_ANSWER, FUND_SPLIT_TITLE, FUND_TITLE } from 'config/constants/fundContent'
import { DEFAULT_META, INDEXABLE_ROUTES } from 'config/constants/meta'
import nfts from 'config/constants/nfts'
import { ROADMAP_INTRO, ROADMAP_NEXT, ROADMAP_SHIPPED } from 'config/constants/roadmap'
import tasks from 'config/constants/tasks'
import teams from 'config/constants/teams'
import { CONTENT_GROUPS, CONTENT_ROUTES, DOCS_GUIDES } from 'config/content/registry'
import { MESSAGE_TEMPLATES } from 'config/localization/messages'

const sourceFiles = fs
  .readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.includes('__tests__') && !file.includes('.test.'))
  .map((file) => Path.join('src', file))

// The first argument of a `t(...)` call when it is a plain string, whatever its quotes and line breaks.
const TRANSLATED_TEXT = /\bt\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`$]*)`)/g
const SEARCH_PLACEHOLDER = /<SearchInput [^>]*?placeholder="([^"]*)"/g
const COMMENT_LINE = /^\s*(\/\/|\*).*$/gm

const getTexts = (file: string): string[] => {
  const source = fs.readFileSync(file, 'utf8').replace(COMMENT_LINE, '')
  const translated = [...source.matchAll(TRANSLATED_TEXT)].map((match) => match[1] ?? match[2] ?? match[3])
  const placeholders = [...source.matchAll(SEARCH_PLACEHOLDER)].map((match) => match[1])
  return [...translated, ...placeholders]
    .map((text) => text.replace(/\\n/g, '\n').replace(/\\(['"`\\])/g, '$1'))
    .filter((text) => text.trim())
}

/** Texts written in the source as the argument of `t`, with the file they are in. */
export const getSourceTexts = () => sourceFiles.flatMap((file) => getTexts(file).map((text) => ({ file, text })))

/** Texts in a constant of the component that shows them, so they cannot be imported. */
const LOCAL_TEXTS = [
  // config/constants/collectiblesFarms.ts
  'All Gardeners',
  'This collectibles farm accepts all Gardeners.',
  // components/PoolModals/Zap/useStakeFlow.ts
  'farm',
  'garden',
  // utils/txError.ts
  'Transaction cancelled',
  'You rejected the request in your wallet. Nothing was sent.',
  'Wallet RPC error',
  'MetaMask could not reach the BSC network. Open MetaMask → Settings → Networks → BNB Smart Chain and set RPC URL to https://bsc-dataseed.bnbchain.org, then retry.',
  'Please try again. Confirm the transaction and make sure you are paying enough gas!',
  // views/ContactUs/ContactUs.tsx
  'Your name',
  'Your email',
  'Subject',
  'Failed to send your message',
  // views/ContentPage/components/AprToApyCalculator.tsx
  'Daily',
  'Weekly',
  'Monthly',
  'Never',
  // views/DevelopmentFund
  'Must be positive',
  'Not a number',
  'Not a valid address',
  'Main burn wallet',
  'Isolated burn wallet',
  'Buy back & burn',
  // views/Home/components/SalesSection/data.ts
  'Farm $PLANT with us and save the planet',
  'Stake and Farm $PLANT token in our farms and gardens.',
  'Buy PLANT',
  'Farm PLANT',
  // views/Profile/components/EditProfileModal/index.tsx
  'Edit Profile',
  'Change Profile Pic',
  'Remove Profile Pic',
  'Enable PLANT',
]

/** Texts kept in a constant and passed to `t` as a variable, which a search of the source cannot see. */
export const CONSTANT_TEXTS: string[] = [
  ...LOCAL_TEXTS,
  ...MESSAGE_TEMPLATES,
  DEFAULT_META.description,
  DOCUMENTATION_TITLE,
  DOCUMENTATION_INTRO,
  NETWORK_SETUP,
  ...NETWORK_SETTINGS.map(([label]) => label),
  ...DOCUMENTATION_SECTIONS.flatMap(({ title, answer, links }) => [title, answer, ...links.map(({ label }) => label)]),
  ...PROJECT_FAQ.flatMap(({ question, answer, link }) => [question, answer, link.label]),
  FUND_TITLE,
  FUND_SPLIT_TITLE,
  FUND_SPLIT_ANSWER,
  FUND_SOURCE,
  ...FUND_SPLIT.map(({ label }) => label),
  ROADMAP_INTRO,
  ...ROADMAP_SHIPPED.map(({ text }) => text),
  ...ROADMAP_NEXT,
  ...INDEXABLE_ROUTES.map(({ name }) => name),
  ...CONTENT_ROUTES.flatMap(({ name, heading, title, description }) => [name, heading, title, description]),
  ...CONTENT_GROUPS.map(({ heading }) => heading),
  ...DOCS_GUIDES.flatMap(({ name, description }) => [name, description]),
  ...nfts.flatMap(({ description, requirement }) => [description, requirement]).filter(Boolean),
  ...[...campaigns, ...tasks].map(({ title }) => title).filter((title) => typeof title === 'string'),
  ...fixedTermGardens.map(({ label }) => label),
  ...teams.map(({ description }) => description),
]
