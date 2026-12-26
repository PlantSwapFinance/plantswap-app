import { ToastContainer } from '@plantswap/uikit'
import useToast from 'hooks/useToast'

const ToastListener = () => {
  const { toasts, remove } = useToast()

  return <ToastContainer toasts={toasts} onRemove={remove} />
}

export default ToastListener
