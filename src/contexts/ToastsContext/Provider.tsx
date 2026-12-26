import React, { createContext, ReactNode, useMemo, useState } from 'react'
import kebabCase from 'lodash/kebabCase'
import { Toast, toastTypes } from '@plantswap/uikit'
import { ToastContextApi } from './types'

export const ToastsContext = createContext<ToastContextApi>(undefined)

export const ToastsProvider: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastContextApi['toasts']>([])

  // The functions stay the same on every render: hooks list them in the dependencies of their effects.
  const actions = useMemo(() => {
    const remove = (id: string) => setToasts((prevToasts) => prevToasts.filter((prevToast) => prevToast.id !== id))

    const createToast = (type: Toast['type']) => (title: string, description?: ReactNode) => {
      const id = kebabCase(title)
      // A toast replaces the one with the same title
      setToasts((prevToasts) => [
        { id, title, description, type },
        ...prevToasts.filter((prevToast) => prevToast.id !== id),
      ])
    }

    return {
      clear: () => setToasts([]),
      remove,
      toastError: createToast(toastTypes.DANGER),
      toastInfo: createToast(toastTypes.INFO),
      toastSuccess: createToast(toastTypes.SUCCESS),
      toastWarning: createToast(toastTypes.WARNING),
    }
  }, [])
  const value = useMemo(() => ({ toasts, ...actions }), [toasts, actions])

  return <ToastsContext.Provider value={value}>{children}</ToastsContext.Provider>
}
