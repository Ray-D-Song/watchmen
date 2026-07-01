import { type ErrorInfo, type ReactNode } from 'react'
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useTranslation } from 'react-i18next'

function formatError(error: unknown) {
  return error instanceof Error ? error : new Error(String(error))
}

function GlobalErrorFallback({ error }: FallbackProps) {
  const { t } = useTranslation()
  const normalizedError = formatError(error)
  const isDev = import.meta.env.DEV

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-2xl">
        <CardContent className="space-y-5 pt-6 text-center">
          <div className="space-y-2">
            <div className="text-5xl font-semibold text-destructive">500</div>
            <h1 className="text-2xl font-semibold">{t('error.global.title')}</h1>
            <p className="text-muted-foreground">{t('error.global.subtitle')}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" onClick={() => window.location.reload()}>
              {t('error.global.reload')}
            </Button>
            <Button type="button" variant="outline" onClick={() => { window.location.href = '/home' }}>
              {t('error.global.goHome')}
            </Button>
          </div>
          {isDev ? (
            <div className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-left">
              <div>
                <div className="text-sm font-semibold text-destructive">Error Message</div>
                <code className="text-sm text-destructive">{normalizedError.message}</code>
              </div>
              {normalizedError.stack ? (
                <pre className="max-h-48 overflow-auto rounded bg-background p-3 text-xs">
                  {normalizedError.stack}
                </pre>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

const handleGlobalError = (error: unknown, errorInfo: ErrorInfo) => {
  console.error('Global Error Boundary caught an error:', error, errorInfo)
}

export default function GlobalErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary FallbackComponent={GlobalErrorFallback} onError={handleGlobalError}>
      {children}
    </ErrorBoundary>
  )
}
