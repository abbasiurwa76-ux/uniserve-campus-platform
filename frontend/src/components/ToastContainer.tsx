import { useEffect } from 'react'
import { Toaster, toast } from 'sonner'
import { useAppSelector, useAppDispatch } from '@/store/hooks'
import { removeToast } from '@/store/uiSlice'

/**
 * Toast notification container using sonner
 * Integrates with Redux UI state for programmatic toasts
 */

export function ToastContainer() {
  const toasts = useAppSelector((state) => state.ui.toasts)
  const dispatch = useAppDispatch()

  useEffect(() => {
    toasts.forEach((item) => {
      const toastFn = toast[item.type] || toast
      
      toastFn(item.message, {
        id: item.id,
        duration: item.duration || 4000,
        onDismiss: () => {
          dispatch(removeToast(item.id))
        },
        onAutoClose: () => {
          dispatch(removeToast(item.id))
        },
      })
    })
  }, [toasts, dispatch])

  return (
    <div aria-live="polite" aria-relevant="additions text" role="status">
      <Toaster
        position="bottom-right"
        expand={false}
        richColors
        closeButton
        theme="system"
      />
    </div>
  )
}
