import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@cloudflare/kumo/components/button'
import { Input } from '@cloudflare/kumo/components/input'
import { AppDialog } from '@/components/app-dialog'
import { DataTable, type DataTableColumn } from '@/components/data-table'
import { useMessage } from '@/contexts/feedback-context'
import { useDataTable } from '@/hooks/use-data-table'
import { projectsService, type ProjectRecord } from '@/services/projects'
import { formatDateTime } from '@/utils/date'

interface ProjectDataTableProps {
  projectId: number
}

interface RecordFilters {
  groupPath: string
  eventAtStart: string
  eventAtEnd: string
}

const defaultFilters: RecordFilters = {
  groupPath: '',
  eventAtStart: '',
  eventAtEnd: '',
}

function toISODateTime(value: string) {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function formatJSON(value: string) {
  if (!value) return '{}'

  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
}

export default function ProjectDataTable({ projectId }: ProjectDataTableProps) {
  const { t } = useTranslation()
  const message = useMessage()
  const [filters, setFilters] = useState<RecordFilters>(defaultFilters)
  const [appliedFilters, setAppliedFilters] = useState<RecordFilters>(defaultFilters)
  const [detailRecord, setDetailRecord] = useState<ProjectRecord | null>(null)

  const recordTable = useDataTable<ProjectRecord>({
    fetcher: useCallback(async ({ page, pageSize }) => {
      const response = await projectsService.listProjectRecords({
        projectId,
        groupPath: appliedFilters.groupPath || undefined,
        eventAtStart: toISODateTime(appliedFilters.eventAtStart),
        eventAtEnd: toISODateTime(appliedFilters.eventAtEnd),
        current: page,
        pageSize,
      })

      return {
        data: response?.data ?? [],
        total: response?.pagination.total ?? 0,
        page: response?.pagination.page ?? page,
        pageSize: response?.pagination.pageSize ?? pageSize,
      }
    }, [appliedFilters, projectId]),
    getErrorMessage: useCallback(() => t('projects.detail.data.loadFailed'), [t]),
    onError: useCallback(() => {
      message.error(t('projects.detail.data.loadFailed'))
    }, [message, t]),
  })

  const applyFilters = () => {
    setAppliedFilters(filters)
    recordTable.resetPage()
    recordTable.reload()
  }

  const resetFilters = () => {
    setFilters(defaultFilters)
    setAppliedFilters(defaultFilters)
    recordTable.resetPage()
    recordTable.reload()
  }

  const recordColumns: DataTableColumn<ProjectRecord>[] = [
    {
      key: 'groupPath',
      title: t('projects.detail.data.columns.groupPath'),
      render: (record) => record.groupPath || '-',
    },
    {
      key: 'eventAt',
      title: t('projects.detail.data.columns.eventAt'),
      render: (record) => formatDateTime(record.eventAt),
    },
    {
      key: 'receivedAt',
      title: t('projects.detail.data.columns.receivedAt'),
      render: (record) => formatDateTime(record.receivedAt),
    },
    {
      key: 'durationMs',
      title: t('projects.detail.data.columns.durationMs'),
      render: (record) => record.durationMs == null ? '-' : `${record.durationMs}ms`,
    },
    {
      key: 'sdk',
      title: t('projects.detail.data.columns.sdk'),
      render: (record) => [record.sdkName, record.sdkVersion].filter(Boolean).join(' ') || '-',
    },
    {
      key: 'runtimeUrl',
      title: t('projects.detail.data.columns.runtimeUrl'),
      render: (record) => (
        <span className="block max-w-80 truncate" title={record.runtimeUrl}>
          {record.runtimeUrl || '-'}
        </span>
      ),
    },
    {
      key: 'actions',
      title: t('projects.detail.data.columns.actions'),
      render: (record) => (
        <Button type="button" size="sm" variant="ghost" onClick={() => setDetailRecord(record)}>
          {t('projects.detail.data.view')}
        </Button>
      ),
    },
  ]

  return (
    <>
      <DataTable
        title={t('projects.detail.tabs.data')}
        columns={recordColumns}
        table={recordTable}
        rowKey={(record) => record.id}
        emptyTitle={t('projects.detail.data.emptyTitle')}
        emptyDescription={t('projects.detail.data.emptyDescription')}
        filters={(
          <>
            <Input
              label={t('projects.detail.data.filters.groupPath')}
              value={filters.groupPath}
              placeholder={t('projects.detail.data.filters.groupPathPlaceholder')}
              onChange={(event) => setFilters(prev => ({ ...prev, groupPath: event.currentTarget.value }))}
            />
            <Input
              type="datetime-local"
              label={t('projects.detail.data.filters.eventAtStart')}
              value={filters.eventAtStart}
              onChange={(event) => setFilters(prev => ({ ...prev, eventAtStart: event.currentTarget.value }))}
            />
            <Input
              type="datetime-local"
              label={t('projects.detail.data.filters.eventAtEnd')}
              value={filters.eventAtEnd}
              onChange={(event) => setFilters(prev => ({ ...prev, eventAtEnd: event.currentTarget.value }))}
            />
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="primary" onClick={applyFilters}>
                {t('projects.detail.data.filters.search')}
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={resetFilters}>
                {t('projects.detail.data.filters.reset')}
              </Button>
            </div>
          </>
        )}
      />

      <AppDialog
        open={!!detailRecord}
        title={t('projects.detail.data.detailTitle')}
        confirmText={t('projects.detail.data.close')}
        onOpenChange={(open) => !open && setDetailRecord(null)}
        onConfirm={() => setDetailRecord(null)}
      >
        {detailRecord && (
          <div className="space-y-4">
            <JSONBlock title={t('projects.detail.data.detail.payload')} value={detailRecord.payloadText} />
            <JSONBlock title={t('projects.detail.data.detail.context')} value={detailRecord.contextText} />
            <JSONBlock title={t('projects.detail.data.detail.runtime')} value={detailRecord.runtimeText} />
            <JSONBlock title={t('projects.detail.data.detail.group')} value={detailRecord.groupText} />
          </div>
        )}
      </AppDialog>
    </>
  )
}

function JSONBlock({ title, value }: { title: string; value: string }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-kumo-default">{title}</h3>
      <pre className="max-h-60 overflow-auto rounded border border-kumo-line bg-kumo-tint/30 p-3 text-xs text-kumo-default">
        {formatJSON(value)}
      </pre>
    </section>
  )
}
