import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type StatusBadgeVariant = 'success' | 'error' | 'warning' | 'info'

interface StatusBadgeProps {
  variant: StatusBadgeVariant
  dot?: boolean
  children: React.ReactNode
  className?: string
}

const dotColors: Record<StatusBadgeVariant, string> = {
  success: 'bg-emerald-500',
  error: 'bg-destructive',
  warning: 'bg-amber-500',
  info: 'bg-sky-500',
}

const badgeVariants: Record<StatusBadgeVariant, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  success: 'secondary',
  error: 'destructive',
  warning: 'outline',
  info: 'secondary',
}

function StatusBadge({ variant, dot, children, className }: StatusBadgeProps) {
  return (
    <Badge variant={badgeVariants[variant]} className={cn(dot && 'gap-1.5', className)}>
      {dot ? <span className={cn('size-1.5 rounded-full', dotColors[variant])} aria-hidden="true" /> : null}
      {children}
    </Badge>
  )
}

export { StatusBadge }
