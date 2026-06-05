import { describe, expect, it } from 'vitest'
import Watchmen from '../src/index'

const testKey = import.meta.env.VITE_TEST_KEY?.trim()
const testEndpoint = import.meta.env.VITE_TEST_ENDPOINT?.trim()

const describeIfConfigured = testKey && testEndpoint ? describe : describe.skip

describeIfConfigured('Watchmen SDK ingestion', () => {
  it('inserts an event through the SDK', async () => {
    const sdk = new Watchmen({
      key: testKey,
      endpoint: testEndpoint,
      context: {
        environment: 'test',
        runner: 'vitest',
      },
      options: {
        batchSend: false,
        useBeacon: false,
        timeout: 10_000,
      },
    })

    const response = await sdk.createGroup(['sdk', 'vitest', 'ingest']).send({
      type: 'vitest.sdk.ingest',
      message: 'Inserted by Vitest SDK ingestion test',
      runId: crypto.randomUUID(),
    })

    expect(response.ok).toBe(true)
    expect(response.status).toBe(204)
  })
})
