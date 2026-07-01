import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@/hooks/use-navigate'

export default function Forbidden() {
  const navigate = useNavigate()
  const { t } = useTranslation()

  return (
    <div className="flex min-h-[calc(100svh-154px)] items-center justify-center bg-background p-6">
      <Card className="w-full max-w-lg">
        <CardContent className="space-y-5 pt-6 text-center">
          <div className="space-y-2">
            <h1 className="text-5xl font-semibold text-amber-500">{t('error.403.title')}</h1>
            <p className="text-muted-foreground">{t('error.403.subtitle')}</p>
          </div>
          <div className="flex justify-center gap-2">
            <Button type="button" onClick={() => navigate('/home')}>
              {t('error.403.goHome')}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>
              {t('error.403.goBack')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
