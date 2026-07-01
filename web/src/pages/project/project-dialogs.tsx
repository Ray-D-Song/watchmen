import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useTranslation } from 'react-i18next'
import { AppDialog } from '@/components/app-dialog'
import { DataFormDialog } from '@/components/data-form-dialog'
import type { Project } from '@/services/projects'
import type { ProjectFormState } from './project-form'
import type { Dispatch, SetStateAction } from 'react'

interface ProjectDialogsProps {
  createModalOpen: boolean
  editingProject: Project | null
  deleteProject: Project | null
  formState: ProjectFormState
  setCreateModalOpen: (open: boolean) => void
  setEditingProject: (project: Project | null) => void
  setDeleteProject: (project: Project | null) => void
  setFormState: Dispatch<SetStateAction<ProjectFormState>>
  onCreate: () => void
  onEdit: () => void
  onDelete: () => void
}

export function ProjectDialogs({
  createModalOpen,
  editingProject,
  deleteProject,
  formState,
  setCreateModalOpen,
  setEditingProject,
  setDeleteProject,
  setFormState,
  onCreate,
  onEdit,
  onDelete,
}: ProjectDialogsProps) {
  const { t } = useTranslation()

  const renderProjectForm = (showStatus: boolean) => (
    <>
      <FormField label={t('projects.form.name')} required>
        <Input
          required
          maxLength={255}
          value={formState.name}
          placeholder={t('projects.form.namePlaceholder')}
          onChange={(event) => setFormState(prev => ({ ...prev, name: event.currentTarget.value }))}
        />
      </FormField>
      <FormField label={t('projects.form.description')}>
        <Textarea
          rows={3}
          value={formState.description}
          placeholder={t('projects.form.descriptionPlaceholder')}
          onChange={(event) => setFormState(prev => ({ ...prev, description: event.currentTarget.value }))}
        />
      </FormField>
      {showStatus && (
        <FormField label={t('projects.form.status')}>
          <Select
            value={String(formState.status ?? 1)}
            onValueChange={(value) => setFormState(prev => ({ ...prev, status: Number(value) }))}
          >
            <SelectTrigger className="w-full">
              <SelectValue>
                {String(formState.status ?? 1) === '1' ? t('projects.status.enabled') : t('projects.status.disabled')}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">{t('projects.status.enabled')}</SelectItem>
              <SelectItem value="0">{t('projects.status.disabled')}</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      )}
    </>
  )

  return (
    <>
      <DataFormDialog
        open={createModalOpen}
        title={t('projects.createProject')}
        confirmText={t('projects.createProject')}
        onOpenChange={setCreateModalOpen}
        onSubmit={onCreate}
      >
        {renderProjectForm(false)}
      </DataFormDialog>

      <DataFormDialog
        open={!!editingProject}
        title={t('projects.editProject')}
        confirmText={t('projects.actions.submit')}
        onOpenChange={(open) => !open && setEditingProject(null)}
        onSubmit={onEdit}
      >
        {renderProjectForm(true)}
      </DataFormDialog>

      <AppDialog
        open={!!deleteProject}
        title={t('projects.confirm.deleteTitle')}
        description={t('projects.confirm.deleteDescription')}
        confirmText={t('projects.actions.delete')}
        confirmVariant="destructive"
        onOpenChange={(open) => !open && setDeleteProject(null)}
        onConfirm={onDelete}
      />
    </>
  )
}
