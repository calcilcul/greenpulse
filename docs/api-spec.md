# REST API v1 Specification — Greenpulse v2

> **Base Path**: `/api/v1`  
> **Format**: JSON (`Content-Type: application/json`)  
> **OpenAPI Docs**: Served automatically at `/docs` (Swagger UI) and `/redoc` by FastAPI  
> **Status**: Phase 0 — Planning & Blueprint

---

## 1. Conventions & Authentication

### Headers
- **User Endpoints**: `Authorization: Bearer <jwt_access_token>`
- **IoT Ingest Endpoint**: `X-Device-Key: <plant_device_api_key>`

### Standard Error Response
```json
{
  "detail": "Human-readable explanation of what went wrong."
}
```
Common HTTP status codes: `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict`, `422 Unprocessable Entity`.

---

## 2. Endpoint Summary

| Group | Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| Health | `GET` | `/health` | None | Service & model loaded status |
| Auth | `POST` | `/auth/register` | None | Create user account |
| Auth | `POST` | `/auth/login` | None | Email/password login → JWT |
| Auth | `POST` | `/auth/demo` | None | 1-click Demo Account login → JWT |
| Auth | `GET` | `/auth/me` | Bearer | Current authenticated user |
| Profile | `GET` | `/profile` | Bearer | Get user profile fields |
| Profile | `PUT` | `/profile` | Bearer | Update bio, avatar, location, phone |
| Plants | `GET` | `/plants` | Bearer | List all plants for current user |
| Plants | `POST` | `/plants` | Bearer | Create a new plant |
| Plants | `GET` | `/plants/{id}` | Bearer | Get single plant detail |
| Plants | `PUT` | `/plants/{id}` | Bearer | Update plant (fixes old Edit bug) |
| Plants | `DELETE` | `/plants/{id}` | Bearer | Delete plant & cascaded history |
| Plants | `POST` | `/plants/{id}/activate` | Bearer | Set as active plant (`Pick Plant`) |
| Plants | `POST` | `/plants/{id}/device-key` | Bearer | Generate/rotate IoT `X-Device-Key` |
| Predict | `POST` | `/predict` | Bearer | Stateless simulation prediction |
| Readings | `POST` | `/plants/{id}/readings` | Bearer | Run hybrid AI & save reading to DB |
| Readings | `GET` | `/plants/{id}/readings` | Bearer | Paginated/filtered history + summary |
| Readings | `GET` | `/plants/{id}/readings/export` | Bearer | Download history as CSV |
| Readings | `PATCH` | `/readings/{id}/watered` | Bearer | Mark reading as watered + notify |
| IoT | `POST` | `/iot/ingest` | Device Key | ESP32 Wokwi sensor ingestion |
| Settings | `GET` | `/settings` | Bearer | Get calibration & sensitivity settings |
| Settings | `PUT` | `/settings` | Bearer | Update settings (live effect on AI) |
| Settings | `POST` | `/settings/reset` | Bearer | Reset settings to metadata defaults |
| Notifications | `GET` | `/notifications` | Bearer | List notifications + unread count |
| Notifications | `PATCH` | `/notifications/{id}/read` | Bearer | Mark single notification as read |
| Notifications | `PATCH` | `/notifications/read-all` | Bearer | Mark all notifications as read |

---

## 3. Core Payload Examples

### 3.1 `GET /api/v1/health`
```json
{
  "status": "ok",
  "model_loaded": true,
  "model_version": "2.0.0",
  "algorithm": "LogisticRegression",
  "database": "connected"
}
```

### 3.2 `POST /api/v1/auth/login` (and `/auth/demo`)
Request (for `/login`):
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```
Response (`200 OK`):
```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "name": "Alex Rivera",
    "email": "demo@greenpulse.app",
    "is_demo": true
  }
}
```

### 3.3 `POST /api/v1/plants`
Request:
```json
{
  "name": "Chamomile",
  "scientific_name": "Matricaria chamomilla",
  "planted_on": "2026-01-15",
  "growth_status": "Healthy — Growing steadily",
  "description": "Indoor window sill pot",
  "notes": "Prefers gentle morning light",
  "min_soil_moisture": 30.0,
  "photo_url": null
}
```

### 3.4 `POST /api/v1/plants/{id}/device-key`
Response (`200 OK` — plain key is returned **only once**):
```json
{
  "plant_id": 1,
  "device_api_key": "gp_xxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "prefix": "gp_xxxx",
  "note": "Store this key securely; it will not be shown again."
}
```

### 3.5 `POST /api/v1/predict` (Simulation) & `POST /api/v1/plants/{id}/readings` (Persisted)
Request:
```json
{
  "soil_moisture_pct": 28.0,
  "temperature_c": 29.5,
  "air_humidity_pct": 52.0,
  "plant_id": 1
}
```
*(For `/plants/{id}/readings`, `plant_id` comes from the path and an optional `source` defaults to `"manual"`.)*

Response (`200 OK` for `/predict`, `201 Created` for `/readings`):
```json
{
  "id": 42,
  "plant_id": 1,
  "source": "manual",
  "input": {
    "soil_moisture_pct": 28.0,
    "soil_moisture_raw": 396.0,
    "temperature_c": 29.5,
    "air_humidity_pct": 52.0
  },
  "prediction": {
    "need_water": true,
    "status_label": "Needs Watering",
    "ml_probability": 0.942,
    "decision_threshold": 0.50,
    "decision_source": "emergency_guardrail",
    "guardrail_triggered": true,
    "guardrail_min_moisture": 30.0
  },
  "agronomic": {
    "vpd_kpa": 1.98,
    "vpd_status": "High",
    "vpd_guidance": "Warm, dry air accelerates evaporation. Monitor soil moisture closely."
  },
  "feature_contributions": [
    {
      "feature": "Soil Moisture",
      "impact": 4.82,
      "direction": "increases_need"
    },
    {
      "feature": "Air Humidity",
      "impact": 0.01,
      "direction": "increases_need"
    },
    {
      "feature": "Temperature",
      "impact": -0.002,
      "direction": "reduces_need"
    }
  ],
  "watered": false,
  "watered_at": null,
  "created_at": "2026-12-26T01:45:00Z"
}
```

### 3.6 `POST /api/v1/iot/ingest` (Wokwi ESP32)
Header: `X-Device-Key: gp_xxxxxxxxxxxxxxxxxxxxxxxxxxxx`

Request (accepts **either** `soil_moisture_raw` or `soil_moisture_pct`):
```json
{
  "soil_moisture_raw": 410,
  "temperature_c": 28.4,
  "air_humidity_pct": 61.0
}
```
Response (`201 Created`): Returns the same structured reading & prediction payload with `"source": "wokwi_iot"`.

### 3.7 `GET /api/v1/plants/{id}/readings?limit=50&offset=0`
Response (`200 OK`):
```json
{
  "plant_id": 1,
  "plant_name": "Chamomile",
  "summary": {
    "total_readings": 18,
    "needs_watering_count": 7,
    "watered_count": 6,
    "avg_soil_moisture_pct": 49.3,
    "latest_status": "Healthy"
  },
  "items": []
}
```

### 3.8 `PUT /api/v1/settings`
Request:
```json
{
  "dry_soil_value": 200.0,
  "wet_soil_value": 900.0,
  "decision_sensitivity": "balanced",
  "default_moisture_threshold": 30.0
}
```
Validation rule: `dry_soil_value` and `wet_soil_value` must not be equal (`422` otherwise).
