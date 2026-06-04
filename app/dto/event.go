package dto

import "encoding/json"

type IngestEventReq struct {
	Payload    json.RawMessage `json:"payload"`
	Context    json.RawMessage `json:"context"`
	Group      []string        `json:"group"`
	Timestamp  string          `json:"timestamp"`
	DurationMS *int64          `json:"durationMs"`
	SDK        IngestSDKReq    `json:"sdk"`
	Runtime    json.RawMessage `json:"runtime"`
}

type IngestSDKReq struct {
	Name    string `json:"name"`
	Version string `json:"version"`
}
