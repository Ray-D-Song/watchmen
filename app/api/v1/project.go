package v1

import (
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/ray-d-song/watchmen/app/dto"
	"github.com/ray-d-song/watchmen/app/infra/httpx"
	"github.com/ray-d-song/watchmen/app/model"
	"github.com/ray-d-song/watchmen/app/service"
)

type ProjectHandler struct {
	service *service.ProjectService
}

func NewProjectHandler(svc *service.ProjectService) *ProjectHandler {
	return &ProjectHandler{service: svc}
}

func (h *ProjectHandler) RegisterRoutes(r chi.Router) {
	r.Post("/list", h.handleList)
	r.Post("/key/list", h.handleListKeys)
	r.Post("/record/list", h.handleListRecords)
	r.Get("/{id}", h.handleGet)
	r.Post("/create", h.handleCreate)
	r.Post("/key/create", h.handleCreateKey)
	r.Put("/update", h.handleUpdate)
	r.Put("/key/update", h.handleUpdateKey)
	r.Delete("/{id}", h.handleDelete)
	r.Delete("/key/{id}", h.handleDeleteKey)
}

func (h *ProjectHandler) RegisterReadRoutes(r chi.Router) {
	r.Post("/list", h.handleList)
	r.Post("/key/list", h.handleListKeys)
	r.Post("/record/list", h.handleListRecords)
	r.Get("/{id}", h.handleGet)
}

func (h *ProjectHandler) RegisterAdminRoutes(r chi.Router) {
	r.Post("/create", h.handleCreate)
	r.Post("/key/create", h.handleCreateKey)
	r.Put("/update", h.handleUpdate)
	r.Put("/key/update", h.handleUpdateKey)
	r.Delete("/{id}", h.handleDelete)
	r.Delete("/key/{id}", h.handleDeleteKey)
}

func (h *ProjectHandler) handleList(w http.ResponseWriter, r *http.Request) {
	var req dto.ListProjectReq
	if err := httpx.BindJSON(r, &req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	if err := httpx.ValidateStruct(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	projects, total, err := h.service.ListProjects(r.Context(), req)
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to list projects"})
		return
	}

	items := make([]dto.ProjectResp, len(projects))
	for i, p := range projects {
		items[i] = toProjectResp(p)
	}

	httpx.WriteJSON(w, http.StatusOK, dto.ListProjectResp{
		PaginatedResponse: dto.PaginatedResponse[dto.ProjectResp]{
			Data: items,
			Pagination: dto.PaginationMeta{
				Page:       req.Page,
				PageSize:   req.PageSize,
				Total:      total,
				TotalPages: req.CalculateTotalPages(total),
			},
		},
	})
}

func (h *ProjectHandler) handleGet(w http.ResponseWriter, r *http.Request) {
	id, err := parseIDParam(r)
	if err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid id"})
		return
	}

	project, err := h.service.GetProject(r.Context(), id)
	if err != nil {
		if err == service.ErrProjectNotFound {
			httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to get project"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, toProjectResp(project))
}

func (h *ProjectHandler) handleCreate(w http.ResponseWriter, r *http.Request) {
	var req dto.CreateProjectReq
	if err := httpx.BindJSON(r, &req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	if err := httpx.ValidateStruct(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	userID, err := httpx.GetUserID(r)
	if err != nil {
		httpx.WriteJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	project, err := h.service.CreateProject(r.Context(), req, userID, "")
	if err != nil {
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to create project"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, toProjectResp(project))
}

func (h *ProjectHandler) handleUpdate(w http.ResponseWriter, r *http.Request) {
	var req dto.UpdateProjectReq
	if err := httpx.BindJSON(r, &req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	if err := httpx.ValidateStruct(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	userID, err := httpx.GetUserID(r)
	if err != nil {
		httpx.WriteJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	project, err := h.service.UpdateProject(r.Context(), req, userID, "")
	if err != nil {
		if err == service.ErrProjectNotFound {
			httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to update project"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, toProjectResp(project))
}

func (h *ProjectHandler) handleDelete(w http.ResponseWriter, r *http.Request) {
	id, err := parseIDParam(r)
	if err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid id"})
		return
	}

	if err := h.service.DeleteProject(r.Context(), id); err != nil {
		if err == service.ErrProjectNotFound {
			httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to delete project"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{"message": "project deleted successfully"})
}

func (h *ProjectHandler) handleListKeys(w http.ResponseWriter, r *http.Request) {
	var req dto.ListProjectKeyReq
	if err := httpx.BindJSON(r, &req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	if err := httpx.ValidateStruct(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	keys, total, err := h.service.ListProjectKeys(r.Context(), req)
	if err != nil {
		if err == service.ErrProjectNotFound {
			httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to list project keys"})
		return
	}

	items := make([]dto.ProjectKeyResp, len(keys))
	for i, key := range keys {
		items[i] = toProjectKeyResp(key)
	}

	httpx.WriteJSON(w, http.StatusOK, dto.ListProjectKeyResp{
		PaginatedResponse: dto.PaginatedResponse[dto.ProjectKeyResp]{
			Data: items,
			Pagination: dto.PaginationMeta{
				Page:       req.Page,
				PageSize:   req.PageSize,
				Total:      total,
				TotalPages: req.CalculateTotalPages(total),
			},
		},
	})
}

func (h *ProjectHandler) handleListRecords(w http.ResponseWriter, r *http.Request) {
	var req dto.ListProjectRecordReq
	if err := httpx.BindJSON(r, &req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	if err := httpx.ValidateStruct(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	records, total, err := h.service.ListProjectRecords(r.Context(), req)
	if err != nil {
		switch err {
		case service.ErrProjectNotFound:
			httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
		case service.ErrInvalidRecordTime:
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		default:
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to list project records"})
		}
		return
	}

	items := make([]dto.ProjectRecordResp, len(records))
	for i, record := range records {
		items[i] = toProjectRecordResp(record)
	}

	httpx.WriteJSON(w, http.StatusOK, dto.ListProjectRecordResp{
		PaginatedResponse: dto.PaginatedResponse[dto.ProjectRecordResp]{
			Data: items,
			Pagination: dto.PaginationMeta{
				Page:       req.Page,
				PageSize:   req.PageSize,
				Total:      total,
				TotalPages: req.CalculateTotalPages(total),
			},
		},
	})
}

func (h *ProjectHandler) handleCreateKey(w http.ResponseWriter, r *http.Request) {
	var req dto.CreateProjectKeyReq
	if err := httpx.BindJSON(r, &req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	if err := httpx.ValidateStruct(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	key, err := h.service.CreateProjectKey(r.Context(), req)
	if err != nil {
		if err == service.ErrProjectNotFound {
			httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to create project key"})
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, toProjectKeyResp(key))
}

func (h *ProjectHandler) handleUpdateKey(w http.ResponseWriter, r *http.Request) {
	var req dto.UpdateProjectKeyReq
	if err := httpx.BindJSON(r, &req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	if err := httpx.ValidateStruct(&req); err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	key, err := h.service.UpdateProjectKey(r.Context(), req)
	if err != nil {
		switch err {
		case service.ErrProjectKeyNotFound:
			httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
		case service.ErrInvalidKeyStatus:
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		default:
			httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to update project key"})
		}
		return
	}

	httpx.WriteJSON(w, http.StatusOK, toProjectKeyResp(key))
}

func (h *ProjectHandler) handleDeleteKey(w http.ResponseWriter, r *http.Request) {
	id, err := parseIDParam(r)
	if err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid id"})
		return
	}

	if err := h.service.DeleteProjectKey(r.Context(), id); err != nil {
		if err == service.ErrProjectKeyNotFound {
			httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to delete project key"})
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]string{"message": "project key deleted successfully"})
}

func parseIDParam(r *http.Request) (uint, error) {
	raw := chi.URLParam(r, "id")
	n, err := strconv.ParseUint(raw, 10, 64)
	if err != nil {
		return 0, err
	}
	return uint(n), nil
}

func toProjectResp(p *model.Project) dto.ProjectResp {
	return dto.ProjectResp{
		ID:                  p.ID,
		Name:                p.Name,
		Description:         p.Description,
		Status:              p.Status,
		CreaterID:           p.CreaterID,
		CreaterUserName:     p.CreaterUserName,
		LastUpdaterID:       p.LastUpdaterID,
		LastUpdaterUserName: p.LastUpdaterUserName,
		CreatedAt:           p.CreatedAt,
		UpdatedAt:           p.UpdatedAt,
	}
}

func toProjectKeyResp(key *model.ProjectKey) dto.ProjectKeyResp {
	return dto.ProjectKeyResp{
		ID:          key.ID,
		ProjectID:   key.ProjectID,
		Name:        key.Name,
		Key:         key.Key,
		Status:      key.Status,
		Description: key.Description,
		CreatedAt:   key.CreatedAt,
		UpdatedAt:   key.UpdatedAt,
	}
}

func toProjectRecordResp(record *model.Record) dto.ProjectRecordResp {
	return dto.ProjectRecordResp{
		ID:               record.ID,
		ProjectID:        record.ProjectID,
		ProjectKeyID:     record.ProjectKeyID,
		GroupPath:        record.GroupPath,
		GroupText:        record.GroupText,
		EventAt:          record.EventAt,
		ReceivedAt:       record.ReceivedAt,
		DurationMS:       record.DurationMS,
		SDKName:          record.SDKName,
		SDKVersion:       record.SDKVersion,
		RuntimeURL:       record.RuntimeURL,
		RuntimeUserAgent: record.RuntimeUserAgent,
		PayloadText:      record.PayloadText,
		ContextText:      record.ContextText,
		RuntimeText:      record.RuntimeText,
		CreatedAt:        record.CreatedAt,
		UpdatedAt:        record.UpdatedAt,
	}
}
