import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { StatusBadge } from '@/components/ui/status-badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLocation } from 'preact-iso'
import { useNavigate } from '@/hooks/use-navigate'
import { projectsService, type Project } from '@/services/projects'
import ProjectDataTable from './data'
import ProjectKeyTable from './key'

type ProjectDetailTab = 'keys' | 'data' | 'settings'

const detailTabs: ProjectDetailTab[] = ['keys', 'data', 'settings']

export default function ProjectDetailPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<ProjectDetailTab>('keys')
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const projectId = Number(location.query.id)

  useEffect(() => {
    let cancelled = false

    async function loadProject() {
      if (!Number.isFinite(projectId) || projectId <= 0) {
        setProject(null)
        setError(t('projects.detail.invalidProject'))
        setLoading(false)
        return
      }

      setLoading(true)
      setError(null)

      try {
        const result = await projectsService.getProject(projectId)
        if (cancelled) return
        setProject(result ?? null)
        setError(result ? null : t('projects.detail.notFound'))
      } catch (err) {
        if (cancelled) return
        console.error('Failed to load project:', err)
        setProject(null)
        setError(t('projects.messages.loadFailed'))
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadProject()

    return () => {
      cancelled = true
    }
  }, [projectId, t])

  const tabs = useMemo(() => detailTabs.map(tab => ({
    value: tab,
    label: t(`projects.detail.tabs.${tab}`),
  })), [t])

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center">
        <Spinner className="size-8" aria-label={t('projects.detail.loading')} />
      </div>
    )
  }

  if (error || !project) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-6">
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{error ?? t('projects.detail.notFound')}</EmptyTitle>
            </EmptyHeader>
          </Empty>
          <div className="flex justify-center">
            <Button type="button" onClick={() => navigate('/project')}>
              {t('projects.detail.backToList')}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-xl font-semibold">{project.name}</h1>
            <StatusBadge variant={project.status === 1 ? 'success' : 'error'} dot>
              {project.status === 1 ? t('projects.status.enabled') : t('projects.status.disabled')}
            </StatusBadge>
          </div>
          {project.description && (
            <p className="max-w-3xl text-sm text-muted-foreground">{project.description}</p>
          )}
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => navigate('/project')}>
          {t('projects.detail.backToList')}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as ProjectDetailTab)}>
        <TabsList variant="line">
          {tabs.map(tab => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="keys">
          <ProjectKeyTable projectId={project.id} />
        </TabsContent>
        <TabsContent value="data">
          <ProjectDataTable projectId={project.id} />
        </TabsContent>
        <TabsContent value="settings">
          <Card className="min-h-80">
            <CardContent className="pt-6">
              <Placeholder
                title={t('projects.detail.tabs.settings')}
                description={t('projects.detail.placeholders.settings')}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function Placeholder({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-2 text-center">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
