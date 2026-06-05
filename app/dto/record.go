package dto

import "time"

type ListProjectRecordReq struct {
	PaginationRequest
	ProjectID    uint   `json:"projectId" binding:"required,min=1"`
	GroupPath    string `json:"groupPath"`
	Payload      string `json:"payload"`
	EventAtStart string `json:"eventAtStart"`
	EventAtEnd   string `json:"eventAtEnd"`
	EventAtOrder string `json:"eventAtOrder"`
}

type ProjectRecordResp struct {
	ID               uint      `json:"id"`
	ProjectID        uint      `json:"projectId"`
	ProjectKeyID     *uint     `json:"projectKeyId"`
	GroupPath        string    `json:"groupPath"`
	GroupText        string    `json:"groupText"`
	EventAt          time.Time `json:"eventAt"`
	ReceivedAt       time.Time `json:"receivedAt"`
	DurationMS       *int64    `json:"durationMs"`
	SDKName          string    `json:"sdkName"`
	SDKVersion       string    `json:"sdkVersion"`
	RuntimeURL       string    `json:"runtimeUrl"`
	RuntimeUserAgent string    `json:"runtimeUserAgent"`
	PayloadText      string    `json:"payloadText"`
	ContextText      string    `json:"contextText"`
	RuntimeText      string    `json:"runtimeText"`
	CreatedAt        time.Time `json:"createdAt"`
	UpdatedAt        time.Time `json:"updatedAt"`
}

type ListProjectRecordResp struct {
	PaginatedResponse[ProjectRecordResp]
}
