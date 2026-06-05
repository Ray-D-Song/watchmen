import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@cloudflare/kumo/components/button'
import { Input } from '@cloudflare/kumo/components/input'
import { CodeHighlighted, ShikiProvider } from '@cloudflare/kumo/code'
import { ArrowDown, ArrowUp } from '@phosphor-icons/react'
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
  payload: string
  eventAtStart: string
  eventAtEnd: string
}

type EventAtOrder = 'asc' | 'desc'

const defaultFilters: RecordFilters = {
  groupPath: '',
  payload: '',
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

function formatPayloadPreview(value: string) {
  return formatJSON(value).replace(/\s+/g, ' ').trim() || '{}'
}

export default function ProjectDataTable({ projectId }: ProjectDataTableProps) {
  const { t } = useTranslation()
  const message = useMessage()
  const [filters, setFilters] = useState<RecordFilters>(defaultFilters)
  const [appliedFilters, setAppliedFilters] = useState<RecordFilters>(defaultFilters)
  const [eventAtOrder, setEventAtOrder] = useState<EventAtOrder>('desc')
  const [detailRecord, setDetailRecord] = useState<ProjectRecord | null>(null)
  const [payloadRecord, setPayloadRecord] = useState<ProjectRecord | null>(null)

  const recordTable = useDataTable<ProjectRecord>({
    fetcher: useCallback(async ({ page, pageSize }) => {
      const response = await projectsService.listProjectRecords({
        projectId,
        groupPath: appliedFilters.groupPath || undefined,
        payload: appliedFilters.payload || undefined,
        eventAtStart: toISODateTime(appliedFilters.eventAtStart),
        eventAtEnd: toISODateTime(appliedFilters.eventAtEnd),
        eventAtOrder,
        current: page,
        pageSize,
      })

      return {
        data: response?.data ?? [],
        total: response?.pagination.total ?? 0,
        page: response?.pagination.page ?? page,
        pageSize: response?.pagination.pageSize ?? pageSize,
      }
    }, [appliedFilters, eventAtOrder, projectId]),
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

  const toggleEventAtOrder = () => {
    setEventAtOrder(order => order === 'desc' ? 'asc' : 'desc')
    recordTable.resetPage()
  }

  const recordColumns: DataTableColumn<ProjectRecord>[] = [
    {
      key: 'groupPath',
      title: t('projects.detail.data.columns.groupPath'),
      render: (record) => record.groupPath || '-',
    },
    {
      key: 'payload',
      title: t('projects.detail.data.columns.payload'),
      render: (record) => {
        const preview = formatPayloadPreview(record.payloadText)
        return (
          <button
            type="button"
            className="block max-w-96 truncate rounded px-1 py-0.5 text-left font-mono text-xs text-kumo-default hover:bg-kumo-tint focus:outline-none focus:ring-2 focus:ring-kumo-line"
            title={preview}
            onClick={() => setPayloadRecord(record)}
          >
            {preview}
          </button>
        )
      },
    },
    {
      key: 'eventAt',
      title: (
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-left font-medium text-kumo-default hover:bg-kumo-tint focus:outline-none focus:ring-2 focus:ring-kumo-line"
          onClick={toggleEventAtOrder}
          aria-label={t(`projects.detail.data.sort.eventAt.${eventAtOrder}`)}
          title={t(`projects.detail.data.sort.eventAt.${eventAtOrder}`)}
        >
          <span>{t('projects.detail.data.columns.eventAt')}</span>
          {eventAtOrder === 'desc'
            ? <ArrowDown size={14} aria-hidden="true" />
            : <ArrowUp size={14} aria-hidden="true" />}
        </button>
      ),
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
              label={t('projects.detail.data.filters.payload')}
              value={filters.payload}
              placeholder={t('projects.detail.data.filters.payloadPlaceholder')}
              onChange={(event) => setFilters(prev => ({ ...prev, payload: event.currentTarget.value }))}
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
              <Button type="button" variant="primary" onClick={applyFilters}>
                {t('projects.detail.data.filters.search')}
              </Button>
              <Button type="button" variant="secondary" onClick={resetFilters}>
                {t('projects.detail.data.filters.reset')}
              </Button>
            </div>
          </>
        )}
      />

      <AppDialog
        open={!!payloadRecord}
        title={t('projects.detail.data.payloadTitle')}
        confirmText={t('projects.detail.data.close')}
        onOpenChange={(open) => !open && setPayloadRecord(null)}
        onConfirm={() => setPayloadRecord(null)}
      >
        {payloadRecord && (
          <ShikiProvider engine="javascript" languages={['json']}>
            <JSONBlock title={t('projects.detail.data.detail.payload')} value={payloadRecord.payloadText} />
          </ShikiProvider>
        )}
      </AppDialog>

      <AppDialog
        open={!!detailRecord}
        title={t('projects.detail.data.detailTitle')}
        confirmText={t('projects.detail.data.close')}
        onOpenChange={(open) => !open && setDetailRecord(null)}
        onConfirm={() => setDetailRecord(null)}
      >
        {detailRecord && (
          <ShikiProvider engine="javascript" languages={['json']}>
            <div className="space-y-4">
              <JSONBlock title={t('projects.detail.data.detail.payload')} value={detailRecord.payloadText} />
              <JSONBlock title={t('projects.detail.data.detail.context')} value={detailRecord.contextText} />
              <JSONBlock title={t('projects.detail.data.detail.runtime')} value={detailRecord.runtimeText} />
              <JSONBlock title={t('projects.detail.data.detail.group')} value={detailRecord.groupText} />
            </div>
          </ShikiProvider>
        )}
      </AppDialog>
    </>
  )
}

function JSONBlock({ title, value }: { title: string; value: string }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-kumo-default">{title}</h3>
      <div className="max-h-60 overflow-auto">
        <CodeHighlighted
          code={formatJSON(value)}
          lang="json"
          showLineNumbers
          showCopyButton
          className="text-xs"
        />
      </div>
    </section>
  )
}
