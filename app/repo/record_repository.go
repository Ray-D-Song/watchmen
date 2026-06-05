package repo

import (
	"context"
	"strings"
	"time"

	"github.com/ray-d-song/watchmen/app/infra/dbx"
	"github.com/ray-d-song/watchmen/app/model"
	"gorm.io/gorm"
)

type RecordRepository interface {
	CreateBatch(ctx context.Context, records []*model.Record) error
	ListByProjectID(ctx context.Context, filter ListProjectRecordFilter) ([]*model.Record, int64, error)
}

type ListProjectRecordFilter struct {
	ProjectID    uint
	GroupPath    string
	Payload      string
	EventAtStart *time.Time
	EventAtEnd   *time.Time
	EventAtOrder string
	Offset       int
	Limit        int
}

type recordRepository struct {
	db *gorm.DB
}

func NewRecordRepository(db *gorm.DB) RecordRepository {
	return &recordRepository{db: db}
}

func (r *recordRepository) CreateBatch(ctx context.Context, records []*model.Record) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		return tx.Create(&records).Error
	})
}

func (r *recordRepository) ListByProjectID(ctx context.Context, filter ListProjectRecordFilter) ([]*model.Record, int64, error) {
	var records []*model.Record
	var total int64

	query := r.db.WithContext(ctx).Model(&model.Record{}).Where("project_id = ?", filter.ProjectID)
	if filter.GroupPath != "" {
		query = query.Where("group_path LIKE ? ESCAPE '\\'", "%"+escapeLike(filter.GroupPath)+"%")
	}
	if filter.Payload != "" {
		query = query.Where("payload_text LIKE ? ESCAPE '\\'", "%"+escapeLike(filter.Payload)+"%")
	}
	if filter.EventAtStart != nil {
		query = query.Where("event_at >= ?", *filter.EventAtStart)
	}
	if filter.EventAtEnd != nil {
		query = query.Where("event_at <= ?", *filter.EventAtEnd)
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	eventAtOrder := "DESC"
	if strings.EqualFold(filter.EventAtOrder, "asc") {
		eventAtOrder = "ASC"
	}

	if err := query.
		Scopes(dbx.Paginate(filter.Offset, filter.Limit)).
		Order("event_at " + eventAtOrder).
		Order("id DESC").
		Find(&records).Error; err != nil {
		return nil, 0, err
	}

	return records, total, nil
}

func escapeLike(value string) string {
	value = strings.ReplaceAll(value, `\`, `\\`)
	value = strings.ReplaceAll(value, `%`, `\%`)
	value = strings.ReplaceAll(value, `_`, `\_`)
	return value
}
