import { ChangeEvent, useCallback, useState } from 'react'

/** The fields of a proposal, and which of them the user has edited: only those show their errors. */
const useProposalForm = <T extends object>(getInitialState: () => T) => {
  const [state, setState] = useState<T>(getInitialState)
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({})

  const updateValue = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setState((prevState) => ({ ...prevState, [key]: value }))
    setTouched((prevTouched) => ({ ...prevTouched, [key]: true }))
  }, [])

  /** For text inputs whose `name` is the field. */
  const handleChange = (evt: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = evt.currentTarget
    updateValue(name as keyof T, value as T[keyof T])
  }

  return { state, setState, touched, updateValue, handleChange }
}

export default useProposalForm
