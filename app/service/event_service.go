package service

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/ray-d-song/watchmen/app/dto"
	"github.com/ray-d-song/watchmen/app/model"
	"github.com/ray-d-song/watchmen/app/repo"
)

var (
	ErrInvalidEventKey = errors.New("invalid event key")
	ErrInvalidEvent    = errors.New("invalid event")
)

type EventService struct {
	keyRepo    repo.ProjectKeyRepository
	recordRepo repo.RecordRepository
}

func NewEventService(keyRepo repo.ProjectKeyRepository, recordRepo repo.RecordRepository) *EventService {
	return &EventService{keyRepo: keyRepo, recordRepo: recordRepo}
}

func (s *EventService) Ingest(ctx context.Context, keyValue string, events []dto.IngestEventReq) error {
	if keyValue == "" {
		return ErrInvalidEventKey
	}
	if len(events) == 0 {
		return ErrInvalidEvent
	}

	key, err := s.keyRepo.FindByKey(ctx, keyValue)
	if err != nil {
		return fmt.Errorf("find project key: %w", err)
	}
	if key == nil || key.Status != model.ProjectKeyStatusEnabled {
		return ErrInvalidEventKey
	}

	now := time.Now()
	records := make([]*model.Record, 0, len(events))
	for _, event := range events {
		record, err := toRecord(key, event, now)
		if err != nil {
			return err
		}
		records = append(records, record)
	}

	if err := s.recordRepo.CreateBatch(ctx, records); err != nil {
		return fmt.Errorf("create records: %w", err)
	}
	return nil
}

func toRecord(key *model.ProjectKey, event dto.IngestEventReq, receivedAt time.Time) (*model.Record, error) {
	payloadText, err := normalizeJSONObject(event.Payload)
	if err != nil {
		return nil, ErrInvalidEvent
	}
	contextText, err := normalizeJSONObject(event.Context)
	if err != nil {
		return nil, ErrInvalidEvent
	}
	runtimeText, err := normalizeJSONObject(event.Runtime)
	if err != nil {
		return nil, ErrInvalidEvent
	}
	groupText, err := normalizeJSONArray(event.Group)
	if err != nil {
		return nil, ErrInvalidEvent
	}

	runtime, err := parseRuntime(runtimeText)
	if err != nil {
		return nil, ErrInvalidEvent
	}

	projectKeyID := key.ID
	return &model.Record{
		ProjectID:        key.ProjectID,
		ProjectKeyID:     &projectKeyID,
		GroupPath:        strings.Join(event.Group, "/"),
		GroupText:        groupText,
		EventAt:          parseEventAt(event.Timestamp, receivedAt),
		ReceivedAt:       receivedAt,
		DurationMS:       event.DurationMS,
		SDKName:          event.SDK.Name,
		SDKVersion:       event.SDK.Version,
		RuntimeURL:       runtime.URL,
		RuntimeUserAgent: runtime.UserAgent,
		PayloadText:      payloadText,
		ContextText:      contextText,
		RuntimeText:      runtimeText,
	}, nil
}

func normalizeJSONObject(raw json.RawMessage) (string, error) {
	if len(raw) == 0 {
		return "{}", nil
	}

	var value map[string]json.RawMessage
	if err := json.Unmarshal(raw, &value); err != nil {
		return "", err
	}
	if value == nil {
		return "", ErrInvalidEvent
	}
	return string(raw), nil
}

func normalizeJSONArray(values []string) (string, error) {
	if values == nil {
		return "[]", nil
	}

	raw, err := json.Marshal(values)
	if err != nil {
		return "", err
	}
	return string(raw), nil
}

type eventRuntime struct {
	URL       string `json:"url"`
	UserAgent string `json:"userAgent"`
}

func parseRuntime(raw string) (eventRuntime, error) {
	var runtime eventRuntime
	if err := json.Unmarshal([]byte(raw), &runtime); err != nil {
		return eventRuntime{}, err
	}
	return runtime, nil
}

func parseEventAt(value string, fallback time.Time) time.Time {
	if value == "" {
		return fallback
	}

	eventAt, err := time.Parse(time.RFC3339Nano, value)
	if err != nil {
		return fallback
	}
	return eventAt
}
