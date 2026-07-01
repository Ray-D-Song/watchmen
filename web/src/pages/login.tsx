import { useForm, Controller } from 'react-hook-form'
import { Alert, AlertAction, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Spinner } from '@/components/ui/spinner'
import { Field, FieldLabel } from '@/components/ui/field'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import isLength from 'validator/lib/isLength'
import type { LoginCredentials } from '@/services/auth'
import { useAuth } from '@/hooks/use-auth'
import LanguageSwitcher from '@/components/language-switcher'
import GLOBAL_CONFIG from '@/config'
import { useNavigate } from '@/hooks/use-navigate'

type AuthMode = 'login' | 'register'

interface LoginForm extends LoginCredentials {
  rememberMe: boolean
  confirmPassword?: string
}

const SAVED_CREDENTIALS_KEY = 'savedCredentials'

export default function Login() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { login, register, loading, error, clearError } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [mode, setMode] = useState<AuthMode>('login')

  const getSavedCredentials = (): Partial<LoginForm> => {
    try {
      const saved = localStorage.getItem(SAVED_CREDENTIALS_KEY)
      return saved ? JSON.parse(saved) : { rememberMe: false }
    } catch {
      return { rememberMe: false }
    }
  }

  const handleCredentialsSave = (data: LoginForm) => {
    if (data.rememberMe) {
      localStorage.setItem(SAVED_CREDENTIALS_KEY, JSON.stringify({
        username: data.username,
        password: data.password,
        rememberMe: true
      }))
    } else {
      localStorage.removeItem(SAVED_CREDENTIALS_KEY)
    }
  }

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors }
  } = useForm<LoginForm>({
    defaultValues: getSavedCredentials()
  })

  useEffect(() => {
    const savedCredentials = getSavedCredentials()
    if (savedCredentials.username) setValue('username', savedCredentials.username)
    if (savedCredentials.password) setValue('password', savedCredentials.password)
    if (savedCredentials.rememberMe) setValue('rememberMe', savedCredentials.rememberMe)
  }, [setValue])

  const onSubmit = async (data: LoginForm) => {
    try {
      setIsSubmitting(true)
      const credentials = {
        username: data.username,
        password: data.password,
      }

      if (mode === 'register') {
        await register(credentials)
      } else {
        await login(credentials)
        handleCredentialsSave(data)
      }

      navigate('/home')
    } catch (err) {
      console.error(`${mode === 'register' ? 'Registration' : 'Login'} failed:`, err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const submitting = loading || isSubmitting

  return (
    <div className="grid min-h-screen place-items-center bg-muted/30 p-6">
      <Card className="w-full max-w-md">
        <CardContent className="pt-6">
          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-3">
                <div className="flex items-center gap-2">
                  <img src={GLOBAL_CONFIG.LOGO_LIGHT} alt="" className="size-8 rounded" />
                  <span className="text-base font-semibold">
                    {GLOBAL_CONFIG.SYSTEM_NAME_TEXT}
                  </span>
                </div>
                <h1 className="text-2xl font-semibold">
                  {mode === 'register' ? t('register.title') : t('login.title')}
                </h1>
              </div>
              <LanguageSwitcher />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertTitle>{error}</AlertTitle>
                <AlertAction>
                  <Button type="button" size="sm" variant="ghost" onClick={clearError}>
                    ×
                  </Button>
                </AlertAction>
              </Alert>
            )}

            <Controller
              name="username"
              control={control}
              rules={{
                required: t('login.validation.usernameRequired'),
                validate: (value) => isLength(value || '', { min: 3 }) || t('login.validation.usernameMinLength')
              }}
              render={({ field }) => (
                <FormField label={t('login.username')} error={errors.username?.message}>
                  <Input
                    {...field}
                    placeholder={t('login.usernamePlaceholder')}
                    autoComplete="username"
                    disabled={submitting}
                    aria-invalid={!!errors.username}
                  />
                </FormField>
              )}
            />

            <Controller
              name="password"
              control={control}
              rules={{
                required: t('login.validation.passwordRequired'),
                validate: (value) => {
                  const minLength = mode === 'register' ? 8 : 6
                  return isLength(value || '', { min: minLength }) ||
                    (mode === 'register'
                      ? t('register.validation.passwordMinLength')
                      : t('login.validation.passwordMinLength'))
                }
              }}
              render={({ field }) => (
                <FormField label={t('login.password')} error={errors.password?.message}>
                  <PasswordInput
                    {...field}
                    placeholder={t('login.passwordPlaceholder')}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    disabled={submitting}
                    aria-invalid={!!errors.password}
                  />
                </FormField>
              )}
            />

            {mode === 'register' && (
              <Controller
                name="confirmPassword"
                control={control}
                rules={{
                  required: t('register.validation.confirmPasswordRequired'),
                  validate: (value) => value === getValues('password') || t('register.validation.passwordMismatch')
                }}
                render={({ field }) => (
                  <FormField label={t('register.confirmPassword')} error={errors.confirmPassword?.message}>
                    <PasswordInput
                      {...field}
                      value={field.value || ''}
                      placeholder={t('register.confirmPasswordPlaceholder')}
                      autoComplete="new-password"
                      disabled={submitting}
                      aria-invalid={!!errors.confirmPassword}
                    />
                  </FormField>
                )}
              />
            )}

            {mode === 'login' && (
              <Controller
                name="rememberMe"
                control={control}
                defaultValue={false}
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <Checkbox
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                      disabled={submitting}
                    />
                    <FieldLabel>{t('login.rememberMe')}</FieldLabel>
                  </Field>
                )}
              />
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? <Spinner className="mr-2" /> : null}
              {submitting
                ? (mode === 'register' ? t('register.registering') : t('login.loggingIn'))
                : (mode === 'register' ? t('register.registerButton') : t('login.loginButton'))}
            </Button>

            <div className="text-center">
              <button
                type="button"
                className="text-sm font-medium text-primary hover:underline"
                onClick={() => {
                  const newMode = mode === 'login' ? 'register' : 'login'
                  setMode(newMode)
                  clearError()
                  setValue('confirmPassword', '')
                }}
              >
                {mode === 'login' ? t('login.noAccount') : t('register.hasAccount')}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
