import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@cloudflare/kumo/components/badge'
import { Button } from '@cloudflare/kumo/components/button'
import { Empty } from '@cloudflare/kumo/components/empty'
import { LayerCard } from '@cloudflare/kumo/components/layer-card'
import { Loader } from '@cloudflare/kumo/components/loader'
import { Tabs } from '@cloudflare/kumo/components/tabs'
import { useLocation } from 'preact-iso'
import { useNavigate } from '@/hooks/use-navigate'
import { projectsService, type Project } from '@/services/projects'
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
        <Loader size="lg" aria-label={t('projects.detail.loading')} />
      </div>
    )
  }

  if (error || !project) {
    return (
      <LayerCard className="p-6">
        <Empty title={error ?? t('projects.detail.notFound')} />
        <div className="mt-4 flex justify-center">
          <Button type="button" variant="primary" onClick={() => navigate('/project')}>
            {t('projects.detail.backToList')}
          </Button>
        </div>
      </LayerCard>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-xl font-semibold text-kumo-default">{project.name}</h1>
            <Badge variant={project.status === 1 ? 'success' : 'error'} appearance="dot">
              {project.status === 1 ? t('projects.status.enabled') : t('projects.status.disabled')}
            </Badge>
          </div>
          {project.description && (
            <p className="max-w-3xl text-sm text-kumo-subtle">{project.description}</p>
          )}
        </div>
        <Button type="button" size="sm" onClick={() => navigate('/project')}>
          {t('projects.detail.backToList')}
        </Button>
      </div>

      <Tabs
        variant="underline"
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as ProjectDetailTab)}
        tabs={tabs}
      />

      {activeTab === 'keys' && (
        <ProjectKeyTable projectId={project.id} />
      )}
      {activeTab !== 'keys' && (
        <LayerCard className="min-h-80 p-6">
          {activeTab === 'data' && (
            <Placeholder title={t('projects.detail.tabs.data')} description={t('projects.detail.placeholders.data')} />
          )}
          {activeTab === 'settings' && (
            <Placeholder title={t('projects.detail.tabs.settings')} description={t('projects.detail.placeholders.settings')} />
          )}
        </LayerCard>
      )}
    </div>
  )
}

function Placeholder({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-2 text-center">
      <h2 className="text-base font-semibold text-kumo-default">{title}</h2>
      <p className="text-sm text-kumo-subtle">{description}</p>
    </div>
  )
}
