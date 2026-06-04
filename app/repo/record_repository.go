package repo

import (
	"context"

	"github.com/ray-d-song/watchmen/app/model"
	"gorm.io/gorm"
)

type RecordRepository interface {
	CreateBatch(ctx context.Context, records []*model.Record) error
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
