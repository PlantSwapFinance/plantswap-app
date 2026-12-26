/**
 * What is left of the Redux `useDispatch`. The actions write to their store when they are called, so
 * `dispatch(action())` has nothing more to do. It is the same function on every render, as callers list it
 * in their hook dependencies.
 *
 * Call the actions directly in new code.
 */
const dispatch = <T>(result: T): T => result

export const useAppDispatch = () => dispatch
