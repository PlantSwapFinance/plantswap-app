import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { DEFAULT_SECONDS_PER_BLOCK } from 'utils/blockTime'
import { BlockState } from '../types'

export const initialState: BlockState = {
  currentBlock: 0,
  initialBlock: 0,
  secondsPerBlock: DEFAULT_SECONDS_PER_BLOCK,
}

export const useBlockStore = create<BlockState>()(
  devtools(
    () => initialState,
    { name: 'block' },
  ),
)

export const setBlock = (payload: number): void => {
  useBlockStore.setState(
    (state) => ({
      currentBlock: payload,
      // First non-zero blockNumber becomes the initialBlock reference.
      initialBlock: state.initialBlock === 0 ? payload : state.initialBlock,
    }),
    false,
    'Block/setBlock',
  )
}

export const setSecondsPerBlock = (secondsPerBlock: number): void => {
  useBlockStore.setState({ secondsPerBlock }, false, 'Block/setSecondsPerBlock')
}
