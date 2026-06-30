FROM debian:bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libsqlite3-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY dist/watchmen-linux-amd64 /app/watchmen-linux-amd64

ENV HOST=0.0.0.0 \
    PORT=8080 \
    DATABASE_URL=/data/data.db

EXPOSE 8080

VOLUME ["/data"]

ENTRYPOINT ["/app/watchmen-linux-amd64"]
