package v1

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/ray-d-song/watchmen/app/dto"
	"github.com/ray-d-song/watchmen/app/infra/httpx"
	"github.com/ray-d-song/watchmen/app/service"
)

const (
	eventKeyHeader      = "X-Watchmen-Key"
	maxEventBodyBytes   = 256 * 1024
	maxBatchEventLength = 5
)

type EventHandler struct {
	service *service.EventService
}

func NewEventHandler(svc *service.EventService) *EventHandler {
	return &EventHandler{service: svc}
}

func (h *EventHandler) RegisterRoutes(r chi.Router) {
	r.Post("/events", h.handleIngest)
}

func (h *EventHandler) handleIngest(w http.ResponseWriter, r *http.Request) {
	key := r.Header.Get(eventKeyHeader)
	if key == "" {
		httpx.WriteJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	events, err := parseIngestEvents(w, r)
	if err != nil {
		httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid event payload"})
		return
	}

	if err := h.service.Ingest(r.Context(), key, events); err != nil {
		if errors.Is(err, service.ErrInvalidEventKey) {
			httpx.WriteJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
			return
		}
		if errors.Is(err, service.ErrInvalidEvent) {
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid event payload"})
			return
		}
		httpx.WriteJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to ingest events"})
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func parseIngestEvents(w http.ResponseWriter, r *http.Request) ([]dto.IngestEventReq, error) {
	defer r.Body.Close()

	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxEventBodyBytes))
	if err != nil {
		return nil, err
	}

	var envelope map[string]json.RawMessage
	if err := json.Unmarshal(body, &envelope); err != nil {
		return nil, err
	}

	if rawEvents, ok := envelope["events"]; ok {
		var events []dto.IngestEventReq
		if err := json.Unmarshal(rawEvents, &events); err != nil {
			return nil, err
		}
		if len(events) == 0 || len(events) > maxBatchEventLength {
			return nil, service.ErrInvalidEvent
		}
		return events, nil
	}

	var event dto.IngestEventReq
	if err := json.Unmarshal(body, &event); err != nil {
		return nil, err
	}
	return []dto.IngestEventReq{event}, nil
}
