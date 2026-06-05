import { http } from '@/utils/fetcher'
import type { Optional } from '@/utils/types'

export interface Project {
  id: number
  name: string
  description: string
  status: number
  createrId: number
  createrUserName: string
  lastUpdaterId: number
  lastUpdaterUserName: string
  createdAt: string
  updatedAt: string
}

export interface CreateProjectRequest {
  name: string
  description?: string
}

export interface UpdateProjectRequest {
  id: number
  name: string
  description?: string
  status?: number
}

export interface ProjectKey {
  id: number
  projectId: number
  name: string
  key: string
  status: number
  description: string
  createdAt: string
  updatedAt: string
}

export interface ProjectRecord {
  id: number
  projectId: number
  projectKeyId?: number | null
  groupPath: string
  groupText: string
  eventAt: string
  receivedAt: string
  durationMs?: number | null
  sdkName: string
  sdkVersion: string
  runtimeUrl: string
  runtimeUserAgent: string
  payloadText: string
  contextText: string
  runtimeText: string
  createdAt: string
  updatedAt: string
}

export interface CreateProjectKeyRequest {
  projectId: number
  name: string
  description?: string
}

export interface UpdateProjectKeyRequest {
  id: number
  name: string
  description?: string
  status: number
}

interface PaginationMeta {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface ProjectListResponse {
  data: Project[]
  pagination: PaginationMeta
}

export interface ProjectListParams {
  current?: number
  pageSize?: number
}

export interface ProjectKeyListResponse {
  data: ProjectKey[]
  pagination: PaginationMeta
}

export interface ProjectKeyListParams {
  projectId: number
  current?: number
  pageSize?: number
}

export interface ProjectRecordListResponse {
  data: ProjectRecord[]
  pagination: PaginationMeta
}

export interface ProjectRecordListParams {
  projectId: number
  groupPath?: string
  payload?: string
  eventAtStart?: string
  eventAtEnd?: string
  eventAtOrder?: 'asc' | 'desc'
  current?: number
  pageSize?: number
}

export const projectsService = {
  listProjects: (params?: ProjectListParams): Promise<Optional<ProjectListResponse>> =>
    http.post('/v1/project/list', {
      page: params?.current ?? 1,
      pageSize: params?.pageSize ?? 20
    }),

  getProject: (id: number): Promise<Optional<Project>> =>
    http.get(`/v1/project/${id}`),

  createProject: (data: CreateProjectRequest): Promise<Optional<Project>> =>
    http.post('/v1/project/create', data, {}, { showSuccessMessage: true }),

  updateProject: (data: UpdateProjectRequest): Promise<Optional<Project>> =>
    http.put('/v1/project/update', data, {}, { showSuccessMessage: true }),

  deleteProject: (id: number): Promise<Optional<{ message: string }>> =>
    http.delete(`/v1/project/${id}`, {}, { showSuccessMessage: true }),

  listProjectKeys: (params: ProjectKeyListParams): Promise<Optional<ProjectKeyListResponse>> =>
    http.post('/v1/project/key/list', {
      projectId: params.projectId,
      page: params.current ?? 1,
      pageSize: params.pageSize ?? 20
    }),

  createProjectKey: (data: CreateProjectKeyRequest): Promise<Optional<ProjectKey>> =>
    http.post('/v1/project/key/create', data, {}, { showSuccessMessage: true }),

  updateProjectKey: (data: UpdateProjectKeyRequest): Promise<Optional<ProjectKey>> =>
    http.put('/v1/project/key/update', data, {}, { showSuccessMessage: true }),

  deleteProjectKey: (id: number): Promise<Optional<{ message: string }>> =>
    http.delete(`/v1/project/key/${id}`),

  listProjectRecords: (params: ProjectRecordListParams): Promise<Optional<ProjectRecordListResponse>> =>
    http.post('/v1/project/record/list', {
      projectId: params.projectId,
      groupPath: params.groupPath,
      payload: params.payload,
      eventAtStart: params.eventAtStart,
      eventAtEnd: params.eventAtEnd,
      eventAtOrder: params.eventAtOrder,
      page: params.current ?? 1,
      pageSize: params.pageSize ?? 20
    }),
}
