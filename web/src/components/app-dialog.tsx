import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

export interface AppDialogProps {
  open: boolean
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  confirmText?: ReactNode
  cancelText?: ReactNode
  confirmVariant?: 'primary' | 'destructive'
  loading?: boolean
  onOpenChange: (open: boolean) => void
  onConfirm?: () => void
}

export function AppDialog({
  open,
  title,
  description,
  children,
  confirmText,
  cancelText,
  confirmVariant = 'primary',
  loading,
  onOpenChange,
  onConfirm,
}: AppDialogProps) {
  const { t } = useTranslation()
  const resolvedCancelText = cancelText ?? t('common.cancel')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" showCloseButton={!loading}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
        {(confirmText || onConfirm) && (
          <DialogFooter>
            <Button type="button" variant="outline" disabled={loading} onClick={() => onOpenChange(false)}>
              {resolvedCancelText}
            </Button>
            <Button
              type="button"
              variant={confirmVariant === 'destructive' ? 'destructive' : 'default'}
              disabled={loading}
              onClick={onConfirm}
            >
              {loading ? <Spinner className="mr-2" /> : null}
              {confirmText}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
