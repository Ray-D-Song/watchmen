import type { ReactNode } from 'react'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'

interface FormFieldProps {
  label: ReactNode
  required?: boolean
  error?: ReactNode
  children: ReactNode
  className?: string
}

function FormField({ label, required, error, children, className }: FormFieldProps) {
  return (
    <Field className={className} data-invalid={error ? true : undefined}>
      <FieldLabel>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </FieldLabel>
      {children}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  )
}

export { FormField }
