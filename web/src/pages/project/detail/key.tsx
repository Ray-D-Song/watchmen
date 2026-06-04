import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { writeText } from 'clipboard-polyfill'
import { Badge } from '@cloudflare/kumo/components/badge'
import { Button } from '@cloudflare/kumo/components/button'
import { EyeIcon, EyeSlashIcon, PlusIcon } from '@phosphor-icons/react'
import { DataTable, type DataTableColumn } from '@/components/data-table'
import { useMessage } from '@/contexts/feedback-context'
import { useDataTable } from '@/hooks/use-data-table'
import { projectsService, type ProjectKey } from '@/services/projects'
import { formatDateTime } from '@/utils/date'
import { ProjectKeyDialogs, defaultProjectKeyForm, type ProjectKeyFormState } from './key-dialog'

interface ProjectKeyTableProps {
  projectId: number
}

function maskKey(value: string) {
  if (value.length <= 8) return value
  return `${value.slice(0, 4)}${'*'.repeat(value.length - 8)}${value.slice(-4)}`
}

export default function ProjectKeyTable({ projectId }: ProjectKeyTableProps) {
  const { t } = useTranslation()
  const message = useMessage()
  const [createOpen, setCreateOpen] = useState(false)
  const [editingKey, setEditingKey] = useState<ProjectKey | null>(null)
  const [deletingKey, setDeletingKey] = useState<ProjectKey | null>(null)
  const [formState, setFormState] = useState<ProjectKeyFormState>(defaultProjectKeyForm)
  const [visibleKeyIds, setVisibleKeyIds] = useState<Set<number>>(() => new Set())

  const keyTable = useDataTable<ProjectKey>({
    fetcher: useCallback(async ({ page, pageSize }) => {
      const response = await projectsService.listProjectKeys({
        projectId,
        current: page,
        pageSize,
      })

      return {
        data: response?.data ?? [],
        total: response?.pagination.total ?? 0,
        page: response?.pagination.page ?? page,
        pageSize: response?.pagination.pageSize ?? pageSize,
      }
    }, [projectId]),
    getErrorMessage: useCallback(() => t('projects.detail.keys.loadFailed'), [t]),
    onError: useCallback(() => {
      message.error(t('projects.detail.keys.loadFailed'))
    }, [message, t]),
  })

  const openCreateKey = () => {
    setFormState(defaultProjectKeyForm)
    setCreateOpen(true)
  }

  const openEditKey = (record: ProjectKey) => {
    setEditingKey(record)
    setFormState({
      name: record.name,
      description: record.description || '',
      status: record.status,
    })
  }

  const openDeleteKey = (record: ProjectKey) => {
    setDeletingKey(record)
  }

  const handleCreateKey = async () => {
    try {
      await projectsService.createProjectKey({
        projectId,
        name: formState.name,
        description: formState.description || undefined,
      })
      message.success(t('projects.detail.keys.createSuccess'))
      setCreateOpen(false)
      setFormState(defaultProjectKeyForm)
      keyTable.reload()
    } catch (err) {
      console.error('Failed to create project key:', err)
      message.error(t('projects.detail.keys.createFailed'))
    }
  }

  const handleEditKey = async () => {
    if (!editingKey) return

    try {
      await projectsService.updateProjectKey({
        id: editingKey.id,
        name: formState.name,
        description: formState.description || undefined,
        status: formState.status,
      })
      message.success(t('projects.detail.keys.updateSuccess'))
      setEditingKey(null)
      setFormState(defaultProjectKeyForm)
      keyTable.reload()
    } catch (err) {
      console.error('Failed to update project key:', err)
      message.error(t('projects.detail.keys.updateFailed'))
    }
  }

  const handleDeleteKey = async () => {
    if (!deletingKey) return

    try {
      await projectsService.deleteProjectKey(deletingKey.id)
      message.success(t('projects.detail.keys.deleteSuccess'))
      setDeletingKey(null)
      keyTable.reload()
    } catch (err) {
      console.error('Failed to delete project key:', err)
      message.error(t('projects.detail.keys.deleteFailed'))
    }
  }

  const toggleKeyVisible = (id: number) => {
    setVisibleKeyIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const copyVisibleKey = async (value: string) => {
    try {
      await writeText(value)
      message.success(t('projects.detail.keys.copySuccess'))
    } catch (err) {
      console.error('Failed to copy project key:', err)
      message.error(t('projects.detail.keys.copyFailed'))
    }
  }

  const keyColumns: DataTableColumn<ProjectKey>[] = [
    {
      key: 'name',
      title: t('projects.detail.keys.columns.name'),
      render: (record) => record.name,
    },
    {
      key: 'key',
      title: t('projects.detail.keys.columns.key'),
      render: (record) => {
        const visible = visibleKeyIds.has(record.id)

        return (
          <div className="flex max-w-80 items-center gap-2">
            {visible ? (
              <button
                type="button"
                className="min-w-0 flex-1 cursor-pointer truncate text-left font-mono text-sm text-kumo-default underline underline-offset-2"
                title={t('projects.detail.keys.copyKey')}
                onClick={() => copyVisibleKey(record.key)}
              >
                {record.key}
              </button>
            ) : (
              <code className="min-w-0 flex-1 truncate font-mono text-sm">
                {maskKey(record.key)}
              </code>
            )}
            <Button
              type="button"
              size="sm"
              shape="square"
              variant="ghost"
              icon={visible ? <EyeSlashIcon size={14} /> : <EyeIcon size={14} />}
              aria-label={visible ? t('projects.detail.keys.hideKey') : t('projects.detail.keys.showKey')}
              title={visible ? t('projects.detail.keys.hideKey') : t('projects.detail.keys.showKey')}
              onClick={() => toggleKeyVisible(record.id)}
            />
          </div>
        )
      },
    },
    {
      key: 'status',
      title: t('projects.detail.keys.columns.status'),
      render: (record) => (
        <Badge variant={record.status === 1 ? 'success' : 'error'} appearance="dot">
          {record.status === 1 ? t('projects.status.enabled') : t('projects.status.disabled')}
        </Badge>
      ),
    },
    {
      key: 'description',
      title: t('projects.detail.keys.columns.description'),
      render: (record) => record.description || '-',
    },
    {
      key: 'createdAt',
      title: t('projects.detail.keys.columns.createdAt'),
      render: (record) => formatDateTime(record.createdAt),
    },
    {
      key: 'actions',
      title: t('projects.detail.keys.columns.actions'),
      render: (record) => (
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={() => openEditKey(record)}>
            {t('projects.actions.edit')}
          </Button>
          <Button type="button" size="sm" variant="secondary-destructive" onClick={() => openDeleteKey(record)}>
            {t('projects.actions.delete')}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <DataTable
        title={t('projects.detail.tabs.keys')}
        columns={keyColumns}
        table={keyTable}
        rowKey={(record) => record.id}
        emptyTitle={t('projects.detail.keys.emptyTitle')}
        emptyDescription={t('projects.detail.keys.emptyDescription')}
        toolbar={(
          <Button type="button" size="sm" variant="primary" icon={<PlusIcon size={14} />} onClick={openCreateKey}>
            {t('projects.detail.keys.create')}
          </Button>
        )}
      />

      <ProjectKeyDialogs
        createOpen={createOpen}
        editingKey={editingKey}
        deletingKey={deletingKey}
        formState={formState}
        setCreateOpen={setCreateOpen}
        setEditingKey={setEditingKey}
        setDeletingKey={setDeletingKey}
        setFormState={setFormState}
        onCreate={handleCreateKey}
        onEdit={handleEditKey}
        onDelete={handleDeleteKey}
      />
    </>
  )
}
