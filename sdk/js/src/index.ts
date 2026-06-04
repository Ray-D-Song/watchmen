export type JsonPrimitive = string | number | boolean | null
export type JsonValue = JsonPrimitive | JsonObject | JsonArray
export type JsonObject = { [key: string]: JsonValue }
export type JsonArray = JsonValue[]

export interface WatchmenOptions {
  /**
   * Include elapsed time since SDK creation in every event.
   */
  recordDuration?: boolean
  /**
   * Request path appended to endpoint for event ingestion.
   */
  ingestPath?: string
  /**
   * Request timeout in milliseconds.
   */
  timeout?: number
  /**
   * Prefer navigator.sendBeacon when available.
   */
  useBeacon?: boolean
  /**
   * Hook for mutating or dropping outbound events.
   */
  beforeSend?: (event: WatchmenEvent) => WatchmenEvent | null | Promise<WatchmenEvent | null>
  /**
   * Custom transport for tests or non-fetch runtimes.
   */
  transport?: WatchmenTransport
}

export interface WatchmenConfig {
  /**
   * Project/client key.
   */
  key: string
  /**
   * Watchmen server origin, for example "https://watchmen.example.com".
   */
  endpoint: string
  /**
   * Global JSON context attached to every event.
   */
  context?: JsonObject
  /**
   * SDK options.
   */
  options?: WatchmenOptions
}

export interface WatchmenEventInput {
  [key: string]: JsonValue | undefined
}

export interface WatchmenEvent {
  key: string
  payload: JsonObject
  context: JsonObject
  group: string[]
  timestamp: string
  durationMs?: number
  sdk: {
    name: '@watchmen/js'
    version: string
  }
  runtime: {
    url?: string
    userAgent?: string
  }
}

export interface WatchmenTransportRequest {
  url: string
  event: WatchmenEvent
  timeout?: number
  useBeacon?: boolean
}

export interface WatchmenTransportResponse {
  ok: boolean
  status?: number
}

export type WatchmenTransport = (request: WatchmenTransportRequest) => Promise<WatchmenTransportResponse>

export class Watchmen {
  readonly key: string
  readonly endpoint: string
  readonly context: JsonObject
  readonly group: string[]

  private readonly options: WatchmenOptions
  private readonly startedAt: number

  constructor(config: WatchmenConfig, group: string[] = []) {
    assertConfig(config)

    this.key = config.key
    this.endpoint = normalizeEndpoint(config.endpoint)
    this.context = { ...(config.context ?? {}) }
    this.group = [...group]
    this.options = {
      ingestPath: '/api/v1/events',
      recordDuration: false,
      useBeacon: true,
      ...config.options,
    }
    this.startedAt = now()
  }

  createGroup(group: string | string[]): Watchmen {
    const nextGroup = Array.isArray(group) ? group : [group]
    return new Watchmen(
      {
        key: this.key,
        endpoint: this.endpoint,
        context: this.context,
        options: this.options,
      },
      [...this.group, ...nextGroup],
    )
  }

  async send(payload: WatchmenEventInput = {}): Promise<WatchmenTransportResponse> {
    const event = await this.prepareEvent(payload)
    if (!event) {
      return { ok: true }
    }

    const transport = this.options.transport ?? defaultTransport
    return transport({
      url: buildIngestUrl(this.endpoint, this.options.ingestPath),
      event,
      timeout: this.options.timeout,
      useBeacon: this.options.useBeacon,
    })
  }

  private async prepareEvent(payload: WatchmenEventInput): Promise<WatchmenEvent | null> {
    const event: WatchmenEvent = {
      key: this.key,
      payload: stripUndefined(payload),
      context: { ...this.context },
      group: [...this.group],
      timestamp: new Date().toISOString(),
      sdk: {
        name: '@watchmen/js',
        version: SDK_VERSION,
      },
      runtime: getRuntime(),
    }

    if (this.options.recordDuration) {
      event.durationMs = Math.max(0, Math.round(now() - this.startedAt))
    }

    if (this.options.beforeSend) {
      return this.options.beforeSend(event)
    }

    return event
  }
}

export default Watchmen

const SDK_VERSION = '0.1.0'

function assertConfig(config: WatchmenConfig): void {
  if (!config || typeof config !== 'object') {
    throw new TypeError('Watchmen config is required')
  }
  if (!config.key) {
    throw new TypeError('Watchmen key is required')
  }
  if (!config.endpoint) {
    throw new TypeError('Watchmen endpoint is required')
  }
}

function normalizeEndpoint(endpoint: string): string {
  const trimmed = endpoint.trim().replace(/\/+$/, '')
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed
  }
  return `https://${trimmed}`
}

function buildIngestUrl(endpoint: string, ingestPath = '/api/v1/events'): string {
  const path = ingestPath.startsWith('/') ? ingestPath : `/${ingestPath}`
  return `${endpoint}${path}`
}

async function defaultTransport(request: WatchmenTransportRequest): Promise<WatchmenTransportResponse> {
  const body = JSON.stringify(request.event)

  if (request.useBeacon && canUseBeacon()) {
    const ok = navigator.sendBeacon(
      request.url,
      new Blob([body], { type: 'application/json' }),
    )
    if (ok) return { ok: true }
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined
  const timeoutId = controller && request.timeout
    ? setTimeout(() => controller.abort(), request.timeout)
    : undefined

  try {
    const response = await fetch(request.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body,
      keepalive: true,
      signal: controller?.signal,
    })

    return {
      ok: response.ok,
      status: response.status,
    }
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}

function canUseBeacon(): boolean {
  return typeof navigator !== 'undefined'
    && typeof navigator.sendBeacon === 'function'
    && typeof Blob !== 'undefined'
}

function getRuntime(): WatchmenEvent['runtime'] {
  return {
    url: typeof location !== 'undefined' ? location.href : undefined,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
  }
}

function now(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()
}

function stripUndefined(input: WatchmenEventInput): JsonObject {
  const output: JsonObject = {}
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) {
      output[key] = value
    }
  }
  return output
}
