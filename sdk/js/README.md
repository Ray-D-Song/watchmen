## Usage

```js
import Watchmen from '@watchmen/js'

const wm = new Watchmen({
    key: 'xxx',
    endpoint: 'https://watchmen.com',
    // any json payload
    context: {
        userId: 'xxxx'
    },
    options: {
        recordDuration: true
    }
})

await wm.send({
    // any json payload
    type: 'page_view'
})
```

```js
const userWm = wm.createGroup(['user'])

await userWm.send({
    // any json payload
    action: 'click_login'
})
```

## Event shape

`send()` posts JSON to `${endpoint}/api/v1/events` by default:

```json
{
  "key": "xxx",
  "payload": {},
  "context": {},
  "group": ["user"],
  "timestamp": "2026-06-04T00:00:00.000Z",
  "durationMs": 1234,
  "sdk": {
    "name": "@watchmen/js",
    "version": "0.1.0"
  },
  "runtime": {
    "url": "https://app.example.com",
    "userAgent": "..."
  }
}
```

## Build

This package uses Microsoft's TypeScript-Go preview compiler.

```bash
pnpm install
pnpm build
```

Build output:

- `dist/index.js`
- `dist/index.d.ts`
