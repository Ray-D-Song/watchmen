/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { toast } from 'sonner'
import type { FeedbackApi } from '@/vite-env'

interface FeedbackContextType {
  message: FeedbackApi
  notification: FeedbackApi
}

const createFeedbackApi = (): FeedbackApi => ({
  success: (message) => toast.success(message),
  error: (message) => toast.error(message),
  info: (message) => toast.info(message),
  warning: (message) => toast.warning(message),
})

const messageApi = createFeedbackApi()
const notificationApi = createFeedbackApi()

const FeedbackContext = createContext<FeedbackContextType | undefined>(undefined)

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const contextValue: FeedbackContextType = useMemo(() => ({
    message: messageApi,
    notification: notificationApi,
  }), [])

  useEffect(() => {
    window.feedback = contextValue
    return () => {
      window.feedback = undefined
    }
  }, [contextValue])

  return (
    <FeedbackContext.Provider value={contextValue}>
      {children}
    </FeedbackContext.Provider>
  )
}

export const useFeedback = (): FeedbackContextType => {
  const context = useContext(FeedbackContext)
  if (!context) {
    throw new Error('useFeedback must be used within a FeedbackProvider')
  }
  return context
}

export const useMessage = (): FeedbackApi => useFeedback().message
export const useNotification = (): FeedbackApi => useFeedback().notification
