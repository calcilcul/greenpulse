# System Architecture — Greenpulse v2

> **Architecture Style**: Layered Modular Monorepo (ML Pipeline + REST API Backend + SPA Frontend + IoT Simulation)  
> **Status**: Phase 0 — Planning & Blueprint

---

## 1. High-Level Architecture

```mermaid
flowchart LR
    subgraph Clients["Clients & Producers"]
        WEB["React + Vite SPA\n(TypeScript + Tailwind)"]
        ESP["Wokwi ESP32 Simulation\n(DHT22 + Soil Sensor)"]
    end

    subgraph Backend["FastAPI Backend (backend/)"]
        API["REST API v1 Routers\n(auth, plants, readings, settings, iot)"]
        SVC["Services Layer\n(Hybrid ML + Calibration + VPD)"]
        ART["Model Artifacts\n(joblib + metadata.json)"]
        DBLAYER["SQLAlchemy ORM"]
    end

    subgraph Data["Persistence"]
        DB[("PostgreSQL 18 (Local Dev + pgAdmin)\nNeon / Supabase PostgreSQL (Prod)")]
    end

    subgraph ML["Offline ML Pipeline (ml/)"]
        RAW["Mendeley Dataset\n(3,000 rows)"]
        TRAIN["Benchmark & Train Script\n(5 Algorithms + CV)"]
    end

    RAW --> TRAIN
    TRAIN -->|"Exports versioned"| ART
    WEB -->|"HTTPS JSON + JWT Bearer"| API
    ESP -->|"HTTP POST + X-Device-Key"| API
    API --> SVC
    SVC --> ART
    API --> DBLAYER
    SVC --> DBLAYER
    DBLAYER --> DB
```

---

## 2. Monorepo Directory Structure

```text
greenpulse/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Automated pytest + tsc + vite build
├── docs/
│   ├── prd.md                     # Product requirements & scope
│   ├── architecture.md            # System architecture, ERD & ADRs
│   ├── design.md                  # UI/UX design tokens & screen specs
│   ├── ml-spec.md                 # Dataset, benchmark & hybrid engine spec
│   ├── api-spec.md                # REST API v1 contract
│   └── progress.md                # Phase checklist & learning log
├── ml/
│   ├── data/                      # Dataset loader/validator & local CSV (gitignored if large)
│   ├── notebooks/                 # Colab-compatible EDA & benchmark notebook (.ipynb)
│   ├── src/                       # Reproducible training & evaluation scripts
│   └── artifacts/                 # greenpulse_model.joblib + model_metadata.json
├── backend/
│   ├── app/
│   │   ├── api/                   # FastAPI routers (/api/v1/*)
│   │   ├── core/                  # Settings/config, JWT security, password hashing
│   │   ├── db/                    # SQLAlchemy engine, session, ORM models, demo seeder
│   │   ├── schemas/               # Pydantic request/response contracts
│   │   └── services/              # Hybrid inference, calibration, VPD, notifications
│   └── tests/                     # Pytest suite (ML contract, auth, CRUD, IoT)
├── frontend/
│   └── src/
│       ├── api/                   # Typed fetch/axios client & interceptors
│       ├── components/            # AppShell, Sidebar, Charts, Gauges, StatusBadges
│       ├── context/               # AuthContext & ActivePlantContext
│       └── pages/                 # Login, SignUp, Dashboard, Monitoring, Control, History, PickPlant, PlantForm, Settings, Notifications, Profile
├── iot/
│   └── wokwi/                     # ESP32 sketch.ino + diagram.json + setup README
├── .gitignore
└── README.md
```

---

## 3. Database Schema (Entity-Relationship Diagram)

```mermaid
erDiagram
    USERS ||--o{ PLANTS : owns
    USERS ||--|| USER_SETTINGS : configures
    USERS ||--o{ SENSOR_READINGS : logs
    USERS ||--o{ NOTIFICATIONS : receives
    PLANTS ||--o{ SENSOR_READINGS : records
    PLANTS ||--o{ NOTIFICATIONS : triggers
    SENSOR_READINGS ||--o{ NOTIFICATIONS : references

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string avatar_url
        string bio
        string country
        string city
        string phone
        boolean is_demo
        datetime created_at
        datetime updated_at
    }

    USER_SETTINGS {
        int id PK
        int user_id FK,UK
        float dry_soil_value
        float wet_soil_value
        string decision_sensitivity
        float default_moisture_threshold
        datetime updated_at
    }

    PLANTS {
        int id PK
        int user_id FK
        string name
        string scientific_name
        date planted_on
        string growth_status
        text description
        text notes
        float min_soil_moisture
        string photo_url
        boolean is_active
        string device_api_key_hash
        string device_api_key_prefix
        datetime created_at
        datetime updated_at
    }

    SENSOR_READINGS {
        int id PK
        int plant_id FK
        int user_id FK
        string source
        float soil_moisture_pct
        float soil_moisture_raw
        float temperature_c
        float air_humidity_pct
        float vpd_kpa
        float ml_probability
        float decision_threshold
        boolean need_water
        string decision_source
        json feature_contributions_json
        boolean watered
        datetime watered_at
        datetime created_at
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        int plant_id FK
        int reading_id FK
        string type
        string title
        text message
        boolean is_read
        datetime created_at
    }
```

### Key Enum / Value Conventions
- `user_settings.decision_sensitivity`: `"conservative"` (threshold `0.35`), `"balanced"` (`0.50`), `"aggressive"` (`0.65`).
- `sensor_readings.source`: `"manual"` | `"simulator"` | `"wokwi_iot"`.
- `sensor_readings.decision_source`: `"ml_model"` | `"emergency_guardrail"`.
- `notifications.type`: `"watering_needed"` | `"watered_confirmed"` | `"guardrail_alert"` | `"iot_ingested"`.

### Indexing Strategy
- Unique index on `users.email`.
- Unique index on `user_settings.user_id`.
- Composite index on `sensor_readings(plant_id, created_at DESC)` for fast History queries & charts.
- Index on `notifications(user_id, is_read, created_at DESC)` for unread badge & log ordering.
- Index on `plants.device_api_key_prefix` for quick IoT device lookup before constant-time hash verification.

---

## 4. Security Architecture

| Concern | Design |
| :--- | :--- |
| **Password Storage** | One-way password hashing using Argon2/bcrypt (`passlib` or `pwdlib` / `argon2-cffi`). Plaintext passwords are never stored or logged. |
| **Session Auth** | Stateless signed JWT (`HS256`, secret loaded via `JWT_SECRET_KEY` env var) with configurable expiration (`ACCESS_TOKEN_EXPIRE_MINUTES`). |
| **Resource Isolation** | Every `/plants`, `/readings`, `/settings`, and `/notifications` query strictly filters by `current_user.id`. Accessing another user's resource returns `404 Not Found`. |
| **Demo Account Safety** | `POST /api/v1/auth/demo` signs into a dedicated `is_demo=True` account seeded automatically on startup if absent. |
| **IoT Device Auth** | Each plant may have a generated random API key sent in header `X-Device-Key`. Only the SHA-256/bcrypt hash and short display prefix (e.g., `gp_a1b2...`) are stored in DB. |
| **CORS** | Configured via `CORS_ORIGINS` environment variable (explicit localhost dev origins in dev; exact Vercel domain in prod — no wildcard `*` with credentials). |
| **Input Validation** | Strict Pydantic v2 schemas enforce physical bounds on sensor values (`0 <= moisture <= 100`, `-10 <= temp <= 60`, `0 <= humidity <= 100`). |

---

## 5. Deployment Architecture (Phase 7 Target)

```mermaid
flowchart TB
    GH["GitHub Repository\n(main branch)"] --> CI["GitHub Actions CI\n(pytest + tsc + vite build)"]
    GH --> FE["Vercel\n(React + Vite Static SPA)"]
    GH --> BE["Render / Railway\n(FastAPI Docker/Python Service)"]
    BE --> PG[("Neon / Supabase\n(Managed PostgreSQL)")]
    FE -->|"VITE_API_BASE_URL"| BE
```

- **Local Development**: Local **PostgreSQL 18** (`postgresql+psycopg://...`, inspected visually via **pgAdmin**), Vite dev server with proxy or explicit `VITE_API_BASE_URL`, FastAPI via `uvicorn`.
- **Production Switch**: Changing only `DATABASE_URL` (pointing to managed Neon/Supabase PostgreSQL), `JWT_SECRET_KEY`, `CORS_ORIGINS`, and `VITE_API_BASE_URL` transitions seamlessly with **100% dev/prod database parity**.

---

## 6. Architecture Decision Records (ADRs)

### ADR-001: Monorepo Over Multi-Repo
- **Decision**: Keep `ml/`, `backend/`, `frontend/`, `iot/wokwi/`, and `docs/` in a single GitHub repository.
- **Rationale**: Simplifies portfolio review (one link tells the full end-to-end story), keeps shared documentation/contracts synchronized, and allows a single CI workflow to validate backend + frontend together.

### ADR-002: React + Vite SPA Over Next.js SSR
- **Decision**: Use React 18/19 + Vite + TypeScript + Tailwind CSS.
- **Rationale**: Greenpulse is an authenticated dashboard application talking to a dedicated Python FastAPI backend. A pure SPA gives cleaner separation of concerns, zero SSR complexity for a learning-focused project, fast HMR, and effortless static hosting on Vercel.

### ADR-003: FastAPI + SQLAlchemy + PostgreSQL from Day 1 (Dev/Prod Parity)
- **Decision**: Build a custom FastAPI backend with SQLAlchemy ORM connected to **local PostgreSQL 18** (managed via **pgAdmin**) using the `psycopg` v3 driver from Day 1, instead of starting on SQLite or delegating auth/data directly to a BaaS.
- **Rationale**: Ensures **100% dev/prod parity** with managed PostgreSQL (Neon/Supabase) in production, unlocks native PostgreSQL types (`JSONB`, strict constraints), avoids late-stage SQLite→PostgreSQL migration bugs, enables visual schema inspection in pgAdmin for learning, and pairs cleanly with a PostgreSQL service container in GitHub Actions CI.

### ADR-004: Local Reproducible ML Pipeline Over Colab-Only Training
- **Decision**: Run primary dataset validation, benchmarking, and artifact generation locally via Python scripts under `ml/src/`, while providing a companion `.ipynb` notebook in `ml/notebooks/` compatible with Google Colab.
- **Rationale**: Prevents "works only in my browser tab" issues, guarantees exact feature ordering metadata, and makes retraining version-controlled and repeatable.

### ADR-005: True Hybrid Decision Engine (ML + Calibration + VPD + Guardrail)
- **Decision**: Decouple raw sensor calibration, ML inference, agronomic context (VPD), and plant-specific safety guardrails into distinct transparent stages.
- **Rationale**: Directly solves the semester 3 bugs (scale mismatch and silent hardcoded override) while giving users an honest, interpretable explanation of every recommendation.

### ADR-006: ESP32 Wokwi Simulation + Per-Plant Device Key
- **Decision**: Replace the disconnected Arduino Uno concept with a Wokwi ESP32 sketch calling `POST /api/v1/iot/ingest` with `X-Device-Key`.
- **Rationale**: Demonstrates realistic IoT-to-Cloud security and architecture while keeping the web **Quick Sample Simulator** as the zero-setup path for visitors.
