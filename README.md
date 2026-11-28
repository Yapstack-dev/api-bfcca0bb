# api

A small service that stores feedback entries in Postgres. The connection string is read from `DATABASE_URL`. The service listens on `PORT` (default 3000). Data routes and `/health` return 503 until the database is ready.

## Endpoints

### GET /
Returns a JSON description of the service and its endpoints.

```
curl http://localhost:3000/
```

### GET /health
Returns `200 {"ok": true}` when ready, otherwise `503 {"ok": false}`.

```
curl http://localhost:3000/health
```

### POST /feedback
Request body: `{"name": "string", "message": "string"}` (both non-empty strings).
Response: `201` with `{"id": 1, "name": "...", "message": "...", "created_at": "ISO timestamp"}`. Invalid input returns `400 {"error": "..."}`.

```
curl -X POST http://localhost:3000/feedback -H 'Content-Type: application/json' -d '{"name":"Ann","message":"Great!"}'
```

### GET /feedback
Response: `200` JSON array of entries (same shape as above), newest first.

```
curl http://localhost:3000/feedback
```
