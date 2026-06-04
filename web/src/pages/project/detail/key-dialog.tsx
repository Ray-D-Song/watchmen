import { useTranslation } from 'react-i18next'
import { Input, Textarea } from '@cloudflare/kumo/components/input'
import { Select } from '@cloudflare/kumo/components/select'
import { AppDialog } from '@/components/app-dialog'
import { DataFormDialog } from '@/components/data-form-dialog'
import type { ProjectKey } from '@/services/projects'

export interface ProjectKeyFormState {
  name: string
  description: string
  status: number
}

interface ProjectKeyDialogsProps {
  createOpen: boolean
  editingKey: ProjectKey | null
  deletingKey: ProjectKey | null
  formState: ProjectKeyFormState
  setCreateOpen: (open: boolean) => void
  setEditingKey: (key: ProjectKey | null) => void
  setDeletingKey: (key: ProjectKey | null) => void
  setFormState: (updater: (prev: ProjectKeyFormState) => ProjectKeyFormState) => void
  onCreate: () => Promise<void>
  onEdit: () => Promise<void>
  onDelete: () => Promise<void>
}

export const defaultProjectKeyForm: ProjectKeyFormState = {
  name: '',
  description: '',
  status: 1,
}

export function ProjectKeyDialogs({
  createOpen,
  editingKey,
  deletingKey,
  formState,
  setCreateOpen,
  setEditingKey,
  setDeletingKey,
  setFormState,
  onCreate,
  onEdit,
  onDelete,
}: ProjectKeyDialogsProps) {
  const { t } = useTranslation()

  const renderKeyForm = (showStatus: boolean) => (
    <>
      <Input
        label={t('projects.detail.keys.form.name')}
        required
        maxLength={100}
        value={formState.name}
        placeholder={t('projects.detail.keys.form.namePlaceholder')}
        onChange={(event) => setFormState(prev => ({ ...prev, name: event.currentTarget.value }))}
      />
      <Textarea
        label={t('projects.detail.keys.form.description')}
        rows={3}
        maxLength={500}
        value={formState.description}
        placeholder={t('projects.detail.keys.form.descriptionPlaceholder')}
        onChange={(event) => setFormState(prev => ({ ...prev, description: event.currentTarget.value }))}
      />
      {showStatus && (
        <Select
          label={t('projects.detail.keys.form.status')}
          value={String(formState.status)}
          onValueChange={(value) => setFormState(prev => ({ ...prev, status: Number(value) }))}
          renderValue={(value) => String(value) === '1' ? t('projects.status.enabled') : t('projects.status.disabled')}
        >
          <Select.Option value="1">{t('projects.status.enabled')}</Select.Option>
          <Select.Option value="0">{t('projects.status.disabled')}</Select.Option>
        </Select>
      )}
    </>
  )

  return (
    <>
      <DataFormDialog
        open={createOpen}
        title={t('projects.detail.keys.createTitle')}
        confirmText={t('projects.detail.keys.create')}
        onOpenChange={setCreateOpen}
        onSubmit={onCreate}
      >
        {renderKeyForm(false)}
      </DataFormDialog>

      <DataFormDialog
        open={!!editingKey}
        title={t('projects.detail.keys.editTitle')}
        confirmText={t('projects.actions.submit')}
        onOpenChange={(open) => !open && setEditingKey(null)}
        onSubmit={onEdit}
      >
        {renderKeyForm(true)}
      </DataFormDialog>

      <AppDialog
        open={!!deletingKey}
        role="alertdialog"
        title={t('projects.detail.keys.deleteTitle')}
        description={t('projects.detail.keys.deleteDescription')}
        confirmText={t('projects.actions.delete')}
        confirmVariant="destructive"
        onOpenChange={(open) => !open && setDeletingKey(null)}
        onConfirm={onDelete}
      />
    </>
  )
}
