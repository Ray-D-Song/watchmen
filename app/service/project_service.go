package service

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"time"

	"github.com/ray-d-song/watchmen/app/dto"
	"github.com/ray-d-song/watchmen/app/model"
	"github.com/ray-d-song/watchmen/app/repo"
)

var (
	ErrProjectNotFound    = errors.New("project not found")
	ErrProjectKeyNotFound = errors.New("project key not found")
	ErrInvalidKeyStatus   = errors.New("invalid project key status")
	ErrInvalidRecordTime  = errors.New("invalid record time")
)

type ProjectService struct {
	repo       repo.ProjectRepository
	keyRepo    repo.ProjectKeyRepository
	recordRepo repo.RecordRepository
}

func NewProjectService(repo repo.ProjectRepository, keyRepo repo.ProjectKeyRepository, recordRepo repo.RecordRepository) *ProjectService {
	return &ProjectService{repo: repo, keyRepo: keyRepo, recordRepo: recordRepo}
}

func (s *ProjectService) CreateProject(ctx context.Context, req dto.CreateProjectReq, creatorID uint, creatorName string) (*model.Project, error) {
	project := &model.Project{
		Name:            req.Name,
		Description:     req.Description,
		Status:          1,
		CreaterID:       creatorID,
		CreaterUserName: creatorName,
	}
	if err := s.repo.Create(ctx, project); err != nil {
		return nil, fmt.Errorf("create project: %w", err)
	}
	return project, nil
}

func (s *ProjectService) GetProject(ctx context.Context, id uint) (*model.Project, error) {
	project, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("find project: %w", err)
	}
	if project == nil {
		return nil, ErrProjectNotFound
	}
	return project, nil
}

func (s *ProjectService) ListProjects(ctx context.Context, req dto.ListProjectReq) ([]*model.Project, int64, error) {
	return s.repo.List(ctx, req.GetOffset(), req.GetLimit())
}

func (s *ProjectService) UpdateProject(ctx context.Context, req dto.UpdateProjectReq, updaterID uint, updaterName string) (*model.Project, error) {
	project, err := s.repo.FindByID(ctx, req.ID)
	if err != nil {
		return nil, fmt.Errorf("find project: %w", err)
	}
	if project == nil {
		return nil, ErrProjectNotFound
	}

	project.Name = req.Name
	project.Description = req.Description
	project.Status = req.Status
	project.LastUpdaterID = updaterID
	project.LastUpdaterUserName = updaterName

	if err := s.repo.Update(ctx, project); err != nil {
		return nil, fmt.Errorf("update project: %w", err)
	}
	return project, nil
}

func (s *ProjectService) DeleteProject(ctx context.Context, id uint) error {
	project, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return fmt.Errorf("find project: %w", err)
	}
	if project == nil {
		return ErrProjectNotFound
	}
	if err := s.repo.Delete(ctx, id); err != nil {
		return fmt.Errorf("delete project: %w", err)
	}
	return nil
}

func (s *ProjectService) ListProjectKeys(ctx context.Context, req dto.ListProjectKeyReq) ([]*model.ProjectKey, int64, error) {
	project, err := s.repo.FindByID(ctx, req.ProjectID)
	if err != nil {
		return nil, 0, fmt.Errorf("find project: %w", err)
	}
	if project == nil {
		return nil, 0, ErrProjectNotFound
	}
	return s.keyRepo.ListByProjectID(ctx, req.ProjectID, req.GetOffset(), req.GetLimit())
}

func (s *ProjectService) CreateProjectKey(ctx context.Context, req dto.CreateProjectKeyReq) (*model.ProjectKey, error) {
	project, err := s.repo.FindByID(ctx, req.ProjectID)
	if err != nil {
		return nil, fmt.Errorf("find project: %w", err)
	}
	if project == nil {
		return nil, ErrProjectNotFound
	}

	value, err := newUUIDV4()
	if err != nil {
		return nil, fmt.Errorf("generate project key: %w", err)
	}

	key := &model.ProjectKey{
		ProjectID:   req.ProjectID,
		Name:        req.Name,
		Key:         value,
		Status:      model.ProjectKeyStatusEnabled,
		Description: req.Description,
	}
	if err := s.keyRepo.Create(ctx, key); err != nil {
		return nil, fmt.Errorf("create project key: %w", err)
	}
	return key, nil
}

func (s *ProjectService) UpdateProjectKey(ctx context.Context, req dto.UpdateProjectKeyReq) (*model.ProjectKey, error) {
	if !isValidProjectKeyStatus(req.Status) {
		return nil, ErrInvalidKeyStatus
	}

	key, err := s.keyRepo.FindByID(ctx, req.ID)
	if err != nil {
		return nil, fmt.Errorf("find project key: %w", err)
	}
	if key == nil {
		return nil, ErrProjectKeyNotFound
	}

	key.Name = req.Name
	key.Description = req.Description
	key.Status = req.Status

	if err := s.keyRepo.Update(ctx, key); err != nil {
		return nil, fmt.Errorf("update project key: %w", err)
	}
	return key, nil
}

func (s *ProjectService) DeleteProjectKey(ctx context.Context, id uint) error {
	key, err := s.keyRepo.FindByID(ctx, id)
	if err != nil {
		return fmt.Errorf("find project key: %w", err)
	}
	if key == nil {
		return ErrProjectKeyNotFound
	}
	if err := s.keyRepo.Delete(ctx, id); err != nil {
		return fmt.Errorf("delete project key: %w", err)
	}
	return nil
}

func (s *ProjectService) ListProjectRecords(ctx context.Context, req dto.ListProjectRecordReq) ([]*model.Record, int64, error) {
	project, err := s.repo.FindByID(ctx, req.ProjectID)
	if err != nil {
		return nil, 0, fmt.Errorf("find project: %w", err)
	}
	if project == nil {
		return nil, 0, ErrProjectNotFound
	}

	eventAtStart, err := parseOptionalRecordTime(req.EventAtStart)
	if err != nil {
		return nil, 0, ErrInvalidRecordTime
	}
	eventAtEnd, err := parseOptionalRecordTime(req.EventAtEnd)
	if err != nil {
		return nil, 0, ErrInvalidRecordTime
	}

	return s.recordRepo.ListByProjectID(ctx, repo.ListProjectRecordFilter{
		ProjectID:    req.ProjectID,
		GroupPath:    req.GroupPath,
		Payload:      req.Payload,
		EventAtStart: eventAtStart,
		EventAtEnd:   eventAtEnd,
		EventAtOrder: req.EventAtOrder,
		Offset:       req.GetOffset(),
		Limit:        req.GetLimit(),
	})
}

func parseOptionalRecordTime(value string) (*time.Time, error) {
	if value == "" {
		return nil, nil
	}

	parsed, err := time.Parse(time.RFC3339Nano, value)
	if err != nil {
		return nil, err
	}
	return &parsed, nil
}

func isValidProjectKeyStatus(status uint8) bool {
	return status == model.ProjectKeyStatusDisabled || status == model.ProjectKeyStatusEnabled
}

func newUUIDV4() (string, error) {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "", err
	}

	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80

	return fmt.Sprintf("%08x-%04x-%04x-%04x-%012x",
		b[0:4],
		b[4:6],
		b[6:8],
		b[8:10],
		b[10:16],
	), nil
}
