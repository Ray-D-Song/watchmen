package dto

import "time"

type ListProjectKeyReq struct {
	PaginationRequest
	ProjectID uint `json:"projectId" binding:"required,min=1"`
}

type CreateProjectKeyReq struct {
	ProjectID   uint   `json:"projectId" binding:"required,min=1"`
	Name        string `json:"name" binding:"required,min=1,max=100"`
	Description string `json:"description" binding:"max=500"`
}

type UpdateProjectKeyReq struct {
	ID          uint   `json:"id" binding:"required,min=1"`
	Name        string `json:"name" binding:"required,min=1,max=100"`
	Description string `json:"description" binding:"max=500"`
	Status      uint8  `json:"status"`
}

type ProjectKeyResp struct {
	ID          uint      `json:"id"`
	ProjectID   uint      `json:"projectId"`
	Name        string    `json:"name"`
	Key         string    `json:"key"`
	Status      uint8     `json:"status"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

type ListProjectKeyResp struct {
	PaginatedResponse[ProjectKeyResp]
}
