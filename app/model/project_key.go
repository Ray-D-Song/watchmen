package model

import "time"

const (
	ProjectKeyStatusDisabled uint8 = 0
	ProjectKeyStatusEnabled  uint8 = 1
)

// ProjectKey represents an SDK key bound to one project.
type ProjectKey struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	ProjectID   uint      `gorm:"not null;index" json:"projectId"`
	Project     Project   `gorm:"constraint:OnUpdate:CASCADE,OnDelete:CASCADE;" json:"-"`
	Name        string    `gorm:"size:100;not null" json:"name"`
	Key         string    `gorm:"size:64;not null;uniqueIndex" json:"key"`
	Status      uint8     `gorm:"not null;default:1;index" json:"status"`
	Description string    `gorm:"size:500" json:"description"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
	Records     []Record  `gorm:"foreignKey:ProjectKeyID" json:"-"`
}
