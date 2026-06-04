package repo

import (
	"context"
	"errors"

	"github.com/ray-d-song/watchmen/app/infra/dbx"
	"github.com/ray-d-song/watchmen/app/model"
	"gorm.io/gorm"
)

type ProjectKeyRepository interface {
	Create(ctx context.Context, key *model.ProjectKey) error
	FindByID(ctx context.Context, id uint) (*model.ProjectKey, error)
	FindByKey(ctx context.Context, value string) (*model.ProjectKey, error)
	ListByProjectID(ctx context.Context, projectID uint, offset, limit int) ([]*model.ProjectKey, int64, error)
	Update(ctx context.Context, key *model.ProjectKey) error
	Delete(ctx context.Context, id uint) error
}

type projectKeyRepository struct {
	db *gorm.DB
}

func NewProjectKeyRepository(db *gorm.DB) ProjectKeyRepository {
	return &projectKeyRepository{db: db}
}

func (r *projectKeyRepository) Create(ctx context.Context, key *model.ProjectKey) error {
	return r.db.WithContext(ctx).Create(key).Error
}

func (r *projectKeyRepository) FindByID(ctx context.Context, id uint) (*model.ProjectKey, error) {
	var key model.ProjectKey
	err := r.db.WithContext(ctx).Where("id = ?", id).First(&key).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &key, nil
}

func (r *projectKeyRepository) FindByKey(ctx context.Context, value string) (*model.ProjectKey, error) {
	var key model.ProjectKey
	err := r.db.WithContext(ctx).Where("key = ?", value).First(&key).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &key, nil
}

func (r *projectKeyRepository) ListByProjectID(ctx context.Context, projectID uint, offset, limit int) ([]*model.ProjectKey, int64, error) {
	var keys []*model.ProjectKey
	var total int64

	query := r.db.WithContext(ctx).Model(&model.ProjectKey{}).Where("project_id = ?", projectID)
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if err := query.
		Scopes(dbx.Paginate(offset, limit)).
		Order("id DESC").
		Find(&keys).Error; err != nil {
		return nil, 0, err
	}

	return keys, total, nil
}

func (r *projectKeyRepository) Update(ctx context.Context, key *model.ProjectKey) error {
	return r.db.WithContext(ctx).Save(key).Error
}

func (r *projectKeyRepository) Delete(ctx context.Context, id uint) error {
	return r.db.WithContext(ctx).Delete(&model.ProjectKey{}, id).Error
}
