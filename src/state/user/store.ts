import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import omit from 'lodash/omit'
import { INITIAL_ALLOWED_SLIPPAGE, DEFAULT_DEADLINE_FROM_NOW } from '../../config/constants'
import { createPersistConfig } from '../persistence/persist'

export interface SerializedToken {
  chainId: number
  address: string
  decimals: number
  symbol?: string
  name?: string
}

export interface SerializedPair {
  token0: SerializedToken
  token1: SerializedToken
}

export interface UserState {
  userExpertMode: boolean

  // only allow swaps on direct pairs
  userSingleHopOnly: boolean

  // user defined slippage tolerance in bips, used in all txns
  userSlippageTolerance: number

  // deadline set by user in minutes, used in all txns
  userDeadline: number

  tokens: {
    [chainId: number]: {
      [address: string]: SerializedToken
    }
  }

  pairs: {
    [chainId: number]: {
      // keyed by token0Address:token1Address
      [key: string]: SerializedPair
    }
  }

  timestamp: number
  audioPlay: boolean
  isDark: boolean

  // whether 3D scenes may render; when false their static fallbacks are shown
  effects3D: boolean
}

const currentTimestamp = () => new Date().getTime()

export const initialState: UserState = {
  userExpertMode: false,
  userSingleHopOnly: false,
  userSlippageTolerance: INITIAL_ALLOWED_SLIPPAGE,
  userDeadline: DEFAULT_DEADLINE_FROM_NOW,
  tokens: {},
  pairs: {},
  timestamp: currentTimestamp(),
  audioPlay: true,
  isDark: false,
  effects3D: true,
}

const pairKey = (token0Address: string, token1Address: string) => `${token0Address};${token1Address}`

export const useUserStore = create<UserState>()(
  devtools(
    persist(() => initialState, createPersistConfig<UserState>('user')),
    { name: 'user' },
  ),
)

export const updateUserExpertMode = ({ userExpertMode }: Pick<UserState, 'userExpertMode'>): void => {
  useUserStore.setState({ userExpertMode, timestamp: currentTimestamp() }, false, 'user/updateUserExpertMode')
}

export const updateUserSingleHopOnly = ({ userSingleHopOnly }: Pick<UserState, 'userSingleHopOnly'>): void => {
  useUserStore.setState({ userSingleHopOnly }, false, 'user/updateUserSingleHopOnly')
}

export const updateUserSlippageTolerance = ({
  userSlippageTolerance,
}: Pick<UserState, 'userSlippageTolerance'>): void => {
  useUserStore.setState(
    { userSlippageTolerance, timestamp: currentTimestamp() },
    false,
    'user/updateUserSlippageTolerance',
  )
}

export const updateUserDeadline = ({ userDeadline }: Pick<UserState, 'userDeadline'>): void => {
  useUserStore.setState({ userDeadline, timestamp: currentTimestamp() }, false, 'user/updateUserDeadline')
}

export const addSerializedToken = ({ serializedToken }: { serializedToken: SerializedToken }): void => {
  const { chainId, address } = serializedToken
  useUserStore.setState(
    ({ tokens }) => ({
      tokens: { ...tokens, [chainId]: { ...tokens?.[chainId], [address]: serializedToken } },
      timestamp: currentTimestamp(),
    }),
    false,
    'user/addSerializedToken',
  )
}

export const removeSerializedToken = ({ chainId, address }: { chainId: number; address: string }): void => {
  useUserStore.setState(
    ({ tokens }) => ({
      tokens: { ...tokens, [chainId]: omit(tokens?.[chainId], address) },
      timestamp: currentTimestamp(),
    }),
    false,
    'user/removeSerializedToken',
  )
}

export const addSerializedPair = ({ serializedPair }: { serializedPair: SerializedPair }): void => {
  const { token0, token1 } = serializedPair
  if (token0.chainId !== token1.chainId || token0.address === token1.address) return
  useUserStore.setState(
    ({ pairs }) => ({
      pairs: {
        ...pairs,
        [token0.chainId]: { ...pairs?.[token0.chainId], [pairKey(token0.address, token1.address)]: serializedPair },
      },
      timestamp: currentTimestamp(),
    }),
    false,
    'user/addSerializedPair',
  )
}

export const removeSerializedPair = ({
  chainId,
  tokenAAddress,
  tokenBAddress,
}: {
  chainId: number
  tokenAAddress: string
  tokenBAddress: string
}): void => {
  // the pair can be saved in either order
  const keys = [pairKey(tokenAAddress, tokenBAddress), pairKey(tokenBAddress, tokenAAddress)]
  useUserStore.setState(
    ({ pairs }) => ({ pairs: { ...pairs, [chainId]: omit(pairs?.[chainId], keys) }, timestamp: currentTimestamp() }),
    false,
    'user/removeSerializedPair',
  )
}

export const muteAudio = (): void => {
  useUserStore.setState({ audioPlay: false }, false, 'user/muteAudio')
}

export const unmuteAudio = (): void => {
  useUserStore.setState({ audioPlay: true }, false, 'user/unmuteAudio')
}

export const toggleTheme = (): void => {
  useUserStore.setState((state) => ({ isDark: !state.isDark }), false, 'user/toggleTheme')
}

export const updateEffects3D = ({ effects3D }: Pick<UserState, 'effects3D'>): void => {
  useUserStore.setState({ effects3D }, false, 'user/updateEffects3D')
}
