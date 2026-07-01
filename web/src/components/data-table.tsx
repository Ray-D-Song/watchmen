import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { DataTableController } from '@/hooks/use-data-table'

export interface DataTableColumn<T> {
  key: string
  title: ReactNode
  width?: string
  className?: string
  render: (record: T) => ReactNode
}

interface DataTableProps<T> {
  title: ReactNode
  columns: DataTableColumn<T>[]
  table: DataTableController<T>
  rowKey: (record: T) => string | number
  toolbar?: ReactNode
  filters?: ReactNode
  emptyTitle?: string
  emptyDescription?: string
}

function getPageRange(page: number, pageSize: number, total: number) {
  if (total === 0) return '0'
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)
  return `${start}-${end}`
}

export function DataTable<T>({
  title,
  columns,
  table,
  rowKey,
  toolbar,
  filters,
  emptyTitle = 'No data',
  emptyDescription = 'There are no rows to show.',
}: DataTableProps<T>) {
  const { t } = useTranslation()
  const {
    data,
    total,
    page,
    pageSize,
    pageSizeOptions,
    loading,
    error,
    setPage,
    setPageSize,
    reload,
  } = table
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const showTable = !error && (loading || data.length > 0)
  const showRefreshOverlay = loading && data.length > 0

  return (
    <section>
      <Card className="overflow-hidden py-0">
        <div className="flex flex-col gap-2 border-b px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold">{title}</h1>
          </div>
          {toolbar ? <div className="flex shrink-0 flex-wrap gap-2">{toolbar}</div> : null}
        </div>

        {filters ? (
          <div className="flex flex-wrap items-end gap-2 border-b bg-muted/40 px-3 py-2">
            {filters}
          </div>
        ) : null}

        {!loading && error ? (
          <div className="flex min-h-52 flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-destructive">{error}</p>
            <Button type="button" onClick={reload}>Retry</Button>
          </div>
        ) : null}

        {!loading && !error && data.length === 0 ? (
          <div className="min-h-52 p-6">
            <Empty>
              <EmptyHeader>
                <EmptyTitle>{emptyTitle}</EmptyTitle>
                <EmptyDescription>{emptyDescription}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        ) : null}

        {showTable ? (
          <div className="relative overflow-x-auto">
            {showRefreshOverlay ? (
              <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-muted">
                <div className="h-full w-1/3 animate-pulse bg-primary" />
              </div>
            ) : null}
            <Table className="min-w-full">
              <TableHeader>
                <TableRow>
                  {columns.map(column => (
                    <TableHead
                      key={column.key}
                      className={`px-3 py-2 text-sm ${column.className ?? ''}`}
                      style={column.width ? { width: column.width } : undefined}
                    >
                      {column.title}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length > 0
                  ? data.map(record => (
                      <TableRow key={rowKey(record)} className={showRefreshOverlay ? 'opacity-70' : undefined}>
                        {columns.map(column => (
                          <TableCell key={column.key} className={`px-3 py-2 text-sm ${column.className ?? ''}`}>
                            {column.render(record)}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  : Array.from({ length: Math.min(5, pageSize) }).map((_, rowIndex) => (
                      <TableRow key={`loading-${rowIndex}`}>
                        {columns.map(column => (
                          <TableCell key={`${column.key}-${rowIndex}`} className={`px-3 py-2 ${column.className ?? ''}`}>
                            <div className="h-3 w-20 animate-pulse rounded bg-muted" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 border-t px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-muted-foreground">
            {total === 0
              ? emptyTitle
              : t('pagination.info', { range: getPageRange(page, pageSize, total), total })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={String(pageSize)} onValueChange={(value) => setPageSize(Number(value))}>
              <SelectTrigger className="w-[120px]" size="sm">
                <SelectValue placeholder={t('pagination.pageSize')} />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map(option => (
                  <SelectItem key={option} value={String(option)}>
                    {t('pagination.perPage')} {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Pagination className="mx-0 w-auto">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    text={t('pagination.previousPage')}
                    href="#"
                    onClick={(event) => {
                      event.preventDefault()
                      if (page > 1) setPage(page - 1)
                    }}
                    className={page <= 1 ? 'pointer-events-none opacity-50' : undefined}
                  />
                </PaginationItem>
                <PaginationItem>
                  <span className="px-2 text-sm text-muted-foreground">
                    {page} / {totalPages}
                  </span>
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext
                    text={t('pagination.nextPage')}
                    href="#"
                    onClick={(event) => {
                      event.preventDefault()
                      if (page < totalPages) setPage(page + 1)
                    }}
                    className={page >= totalPages ? 'pointer-events-none opacity-50' : undefined}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      </Card>
    </section>
  )
}
