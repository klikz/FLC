# FLC deployment and operations

## Runtime prerequisites

- Go version declared by `backend/go.mod`
- Node.js 22 and npm for frontend builds
- PostgreSQL reachable from the backend host
- Write access to `backend/logs` and `backend/uploads`

Run the backend with `backend` as its working directory. The executable uses relative paths for `config/config.toml`, `migrations`, `web`, `uploads`, and logs.

## Configuration and environment variables

Safe defaults are loaded from `backend/config/config.toml`, then environment variables override them. `FLC_JWT_SECRET` is required and must be a long random secret; the repository contains no runtime secret.

Supported environment variables:

- `FLC_SERVER_PORT`, `FLC_CORS_ALLOWED_ORIGINS` (comma separated), `FLC_REQUEST_TIMEOUT_SEC`, `FLC_MAX_UPLOAD_MB`
- `FLC_DB_HOST`, `FLC_DB_PORT`, `FLC_DB_USER`, `FLC_DB_PASSWORD`, `FLC_DB_NAME`, `FLC_DB_SSLMODE`
- `FLC_DB_MAX_OPEN_CONNS`, `FLC_DB_MAX_IDLE_CONNS`, `FLC_DB_CONN_MAX_LIFETIME_MINUTES`
- `FLC_JWT_SECRET`
- `FLC_LOG_FILE`, `FLC_LOG_LEVEL`

Production should use TLS-enabled PostgreSQL, an origin whitelist, and secrets supplied by the deployment platform. Uploaded files are not public: the frontend requests authenticated, short-lived signed URLs before displaying or downloading them.

## Build and run

From the repository root:

```sh
cd frontend
npm ci
npm run lint
npm test
npm run build

cd ../backend
go test ./...
go vet ./...
go build -o flc-api ./cmd/api
export FLC_JWT_SECRET='replace-with-a-long-random-secret'
export FLC_DB_PASSWORD='replace-with-database-password'
./flc-api
```

The frontend build is written to `backend/web`, where the backend serves it. On startup, the backend connects to PostgreSQL and runs all migrations before accepting HTTP traffic. Migrations use a PostgreSQL advisory lock, so concurrent instances serialize schema updates. A database or migration failure terminates startup.

For local development, run `go run ./cmd/api` from `backend` and `npm run dev` from `frontend`. Vite proxies `/api` and `/uploads` to `http://localhost:8080`.

## Health and readiness

- **Liveness:** `GET /healthz` returns `200` while the HTTP process is healthy.
- **Readiness:** `GET /readyz` checks PostgreSQL with a short timeout and returns `200` only when it is usable.
- **Frontend smoke check:** after deploying `backend/web`, `GET /` should return the SPA HTML with status `200`.

Use a startup grace period long enough for database connection and migrations. A failed startup should remain failed for the service manager to restart with backoff rather than receiving traffic.

## Logging and rotation

The backend writes each log event to stdout and to the configured log file. A bare filename such as `flc.log` is placed under `backend/logs`. The process keeps the file open and does not rotate it itself.

In containers, collect stdout with the platform log driver and set size/retention limits there. On Linux hosts, configure `logrotate` for the configured file. Because the application does not reopen logs on a signal, use `copytruncate` or restart the service after rotation. A starting policy is daily rotation, 14 retained files, compression, and a size cap appropriate to available disk space.

On Windows hosts, use a scheduled task or log agent with equivalent size and retention controls. Prefer a tool that can truncate an open file safely; otherwise stop the service, rotate the file, and restart it. Monitor disk usage for both logs and uploaded files, and keep uploads on persistent storage with a separate backup/retention policy.
