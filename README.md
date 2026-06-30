# Watchmen

Self-hosted event analytics platform with a Go API, embedded Preact dashboard, and a JavaScript SDK for collecting events from your apps.

## Development

Install dependencies and run the app locally:

```bash
task install
task dev
```

Build from source:

```bash
task build
```

Other useful tasks:

```bash
task test
task web:lint
task web:type-check
```

Copy [`.env.example`](.env.example) to `.env` and adjust settings before running locally. The JavaScript SDK lives in [`sdk/js`](sdk/js).

## Deployment

Prebuilt Linux amd64 artifacts are published manually from GitHub Actions (**Release Linux amd64**). Each run creates:

- a GitHub Release with `watchmen-linux-amd64-<timestamp>.tar.gz`
- a container image at `ghcr.io/ray-d-song/watchmen:latest` (also tagged as `watchmen-linux-amd64-<timestamp>`)

The server embeds the built web UI, so you only need the binary or the container image to run the app.

### Binary

1. Download the latest `watchmen-linux-amd64-<timestamp>.tar.gz` from [GitHub Releases](https://github.com/Ray-D-Song/watchmen/releases).
2. Extract the archive:

```bash
tar -xzf watchmen-linux-amd64-<timestamp>.tar.gz
```

This produces a single executable named `watchmen-linux-amd64`.

3. Create a `.env` file next to the binary. Start from [`.env.example`](.env.example) and set at least:

```bash
PORT=8080
HOST=0.0.0.0
FRONTEND_DOMAIN=https://your-frontend.example.com
DATABASE_TYPE=sqlite
DATABASE_URL=./data.db
SESSION_SECRET=replace-with-a-long-random-secret
```

4. Run the server:

```bash
chmod +x watchmen-linux-amd64
./watchmen-linux-amd64
```

The app listens on `HOST:PORT` (default `0.0.0.0:8080`). SQLite data is stored at the path in `DATABASE_URL`.

For production, run the binary under a process manager such as `systemd` and place it behind a reverse proxy if you need HTTPS.

### Docker

Pull the image from GitHub Container Registry:

```bash
docker pull ghcr.io/ray-d-song/watchmen:latest
```

Run it with a persistent volume for the SQLite database:

```bash
docker run -d \
  --name watchmen \
  -p 8080:8080 \
  -v watchmen-data:/data \
  -e SESSION_SECRET=replace-with-a-long-random-secret \
  -e FRONTEND_DOMAIN=https://your-frontend.example.com \
  ghcr.io/ray-d-song/watchmen:latest
```

The image defaults to:

- `HOST=0.0.0.0`
- `PORT=8080`
- `DATABASE_URL=/data/data.db`

Override any setting with `-e` flags. See [`.env.example`](.env.example) for the full list of supported environment variables.

To use your own `.env` file:

```bash
docker run -d \
  --name watchmen \
  -p 8080:8080 \
  -v watchmen-data:/data \
  --env-file .env \
  ghcr.io/ray-d-song/watchmen:latest
```

If the package is private, authenticate to GHCR first:

```bash
echo "$GITHUB_TOKEN" | docker login ghcr.io -u <github-username> --password-stdin
```

To pin a specific release, use the timestamp tag instead, for example `ghcr.io/ray-d-song/watchmen:watchmen-linux-amd64-20260629T120000Z`.
