package model

import "time"

// Record stores one generic SDK event using portable text JSON fields.
type Record struct {
	ID uint `gorm:"primaryKey" json:"id"`

	ProjectID uint    `gorm:"not null;index:idx_records_project_event_at,priority:1;index:idx_records_project_group_event_at,priority:1" json:"projectId"`
	Project   Project `gorm:"constraint:OnUpdate:CASCADE,OnDelete:CASCADE;" json:"-"`

	ProjectKeyID *uint       `gorm:"index" json:"projectKeyId"`
	ProjectKey   *ProjectKey `gorm:"constraint:OnUpdate:CASCADE,OnDelete:SET NULL;" json:"-"`

	GroupPath string `gorm:"size:500;not null;default:'';index:idx_records_project_group_event_at,priority:2" json:"groupPath"`
	GroupText string `gorm:"type:text;not null" json:"groupText"`

	EventAt    time.Time `gorm:"not null;index:idx_records_project_event_at,priority:2,sort:desc;index:idx_records_project_group_event_at,priority:3,sort:desc" json:"eventAt"`
	ReceivedAt time.Time `gorm:"not null" json:"receivedAt"`

	DurationMS *int64 `json:"durationMs"`

	SDKName    string `gorm:"size:100" json:"sdkName"`
	SDKVersion string `gorm:"size:50" json:"sdkVersion"`

	RuntimeURL       string `gorm:"type:text" json:"runtimeUrl"`
	RuntimeUserAgent string `gorm:"type:text" json:"runtimeUserAgent"`

	PayloadText string `gorm:"type:text;not null" json:"payloadText"`
	ContextText string `gorm:"type:text;not null" json:"contextText"`
	RuntimeText string `gorm:"type:text;not null" json:"runtimeText"`

	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}
