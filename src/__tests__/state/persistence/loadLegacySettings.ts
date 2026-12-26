/**
 * Run by `migrateLegacyStorage.test.ts` in a process of its own, because the
 * stores read localStorage only once, when their modules load.
 */
const saved = new Map<string, string>([
  ['redux_localstorage_simple_user', JSON.stringify({ isDark: true, userSlippageTolerance: 123 })],
  ['redux_localstorage_simple_transactions', JSON.stringify({ 56: { '0xabc': { hash: '0xabc' } } })],
])
const localStorage = {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => saved.set(key, value),
  removeItem: (key: string) => saved.delete(key),
}
Object.assign(globalThis, { localStorage, window: Object.assign(globalThis, { localStorage }) })

const { useUserStore } = await import('state/user/store')
const { useTransactionsStore } = await import('state/transactions/store')
const { isDark, userSlippageTolerance } = useUserStore.getState()

console.info(
  JSON.stringify({
    isDark,
    userSlippageTolerance,
    hashes: Object.keys(useTransactionsStore.getState()[56] ?? {}),
    legacyKeys: [...saved.keys()].filter((key) => key.startsWith('redux_')),
  }),
)

export {}
