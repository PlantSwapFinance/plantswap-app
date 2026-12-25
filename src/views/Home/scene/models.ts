import { createContext, useContext } from 'react'

/**
 * Whether to download the barn and the coin. The valley above the router
 * waits until a page shows them. One switch for both: the barn wears the coin
 * as its sign.
 */
export const ModelsContext = createContext(true)

export const useModels = (): boolean => useContext(ModelsContext)
