# Greenpulse v2 — Smart Watering AI Decision Support System

> A full-stack AI & IoT-ready indoor plant care platform rebuilt from scratch — upgrading an academic semester 3 prototype into a reproducible, tested, production-ready portfolio project.

![Status](https://img.shields.io/badge/Status-Production%20Ready-0F5132)
![Python](https://img.shields.io/badge/Python-3.12%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React%2019-Vite%20%2B%20TypeScript-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)
![Pytest](https://img.shields.io/badge/Pytest-19%20passed-198754?logo=pytest&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6%20passed-6E9F18?logo=vitest&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-0C3B22)

---

## Overview

Greenpulse helps household indoor plant owners make consistent, data-driven watering decisions. Instead of relying on guesswork or opaque hardcoded thresholds, it executes a **True Hybrid Decision Engine**:

1. **Bidirectional Sensor Calibration** (`0–100%` ↔ raw capacitive sensor readings, supporting both standard and inverted ESP32 polarities via user **Settings**).
2. **Versioned Machine Learning Inference** (benchmarked across 5 classifiers on the audited Mendeley *Kaur, Bhatt, & Raja, 2023* dataset).
3. **Agronomic Context (VPD)** — *Vapor Pressure Deficit* computed via the Tetens equation from temperature and air humidity to highlight evaporative stress honestly.
4. **Plant-Specific Safety Guardrails** — transparent distinction between pure ML decisions and emergency `min_soil_moisture` overrides.
5. **IoT Readiness** — authenticated `POST /api/v1/iot/ingest` endpoint paired with a ready-to-run **Wokwi ESP32** simulation (`iot/wokwi/`) and built-in **Web Quick Sample Simulator**.

---

## Screenshots

### Dashboard & Pick Plant
| Dashboard (Bento Overview & Hybrid AI Decision) | Pick Your Plant (Search, Filter & Sort) |
| :---: | :---: |
| ![Greenpulse Dashboard](docs/screenshots/dashboard.png) | ![Greenpulse Pick Plant](docs/screenshots/pick-plant.png) |

### Monitoring, AI Simulator & Profile
| Monitoring (Recharts Gauge & Quick Input) | Control (Interactive AI Simulation Mode) |
| :---: | :---: |
| ![Greenpulse Monitoring](docs/screenshots/monitoring.png) | ![Greenpulse AI Simulator](docs/screenshots/simulator.png) |

| Gardener Profile (Live PostgreSQL Care Stats & Security) |
| :---: |
| ![Greenpulse Profile](docs/screenshots/profile.png) |

---

## Engineering Upgrades (Academic Prototype → v2)

| Problem in Semester 3 Prototype | Greenpulse v2 Fix |
| :--- | :--- |
| Swapped ML feature order in `main.py` (`[temp, moisture, humidity]` vs `[moisture, temp, humidity]`) | Locked feature contract in `model_metadata.json` + automated `pytest` & CI check |
| Raw ADC vs percentage scale mismatch at inference | Bidirectional Dry/Wet sensor calibration layer configurable in **Settings** |
| Hardcoded `if moisture < 35` override masking ML (`Confidence: NaN%`) | **True Hybrid Decision Engine** exposing ML probability, threshold check, guardrail status, VPD, and log-odds feature contributions |
| Single Colab model without addressing dataset feature bias | Reproducible 5-model benchmark + Bronze→Silver data audit documenting `Soil Moisture` dominance |
| Client-side `localStorage` only; broken Edit Plant & static Settings | **FastAPI + SQLAlchemy 2.0 + PostgreSQL 18** (dev/prod parity), JWT + Argon2id auth, 1-click Demo Account, and all 11 routes wired end-to-end |
| Disconnected Arduino Uno simulation | **ESP32 Wokwi** simulation (`iot/wokwi/`) pushing authenticated telemetry with hashed `X-Device-Key` |

---

## System Architecture

```mermaid
flowchart LR
  User["Browser User (React + Vite + TypeScript)"] -->|"JWT Bearer API calls"| API["FastAPI REST API (/api/v1)"]
  ESP32["Wokwi ESP32 / Sensor Node"] -->|"POST /iot/ingest (X-Device-Key)"| API
  API --> Cal["Calibration Layer (Dry / Wet Anchors)"]
  Cal --> ML["Hybrid ML Engine (LogisticRegression + Guardrail)"]
  Cal --> VPD["Agronomic VPD (Tetens Equation)"]
  ML --> DB[("PostgreSQL 18 (JSONB + 5 Tables)")]
  VPD --> DB
  API --> DB
```

---

## Machine Learning Audit & 5-Model Benchmark

Before training, `ml/src/audit_data.py` audited the original **3,000-row** Mendeley dataset (Bronze) and quarantined **2 severe label-noise rows** (`row[30]`, `row[33]`) where `Pump Data = 0` despite critically dry soil (`395.47` and `462.16`). This produced the **2,998-row** Silver dataset (`class overlap: 1,285 → 0 rows`), improving `LogisticRegression` CV Balanced Accuracy (`0.9971 → 0.9984`) and Brier Score (`0.0085 → 0.0075`).

> **Honest Engineering Note:** Pearson correlation with `Pump Data` is **`Soil Moisture: -0.8562`**, **`Temperature: +0.0054`**, and **`Air Humidity: +0.0013`**. Because the raw dataset is dominated by soil moisture alone, Greenpulse v2 layers **VPD (evaporative stress)** and **per-plant minimum moisture guardrails** rather than pretending the ML model deeply understands microclimate stress.

| Model | CV Balanced Acc | Test F1 | ROC-AUC | Brier Score | Latency (median) | Selected |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **LogisticRegression** | `0.9984 ± 0.0020` | `0.9984` | `1.0000` | `0.0075` | `0.94 ms` | **Yes** |
| DecisionTree | `1.0000 ± 0.0000` | `1.0000` | `1.0000` | `0.0000` | `0.66 ms` | No |
| RandomForest | `1.0000 ± 0.0000` | `1.0000` | `1.0000` | `0.0011` | `54.09 ms` | No |
| SVM_RBF (calibrated) | `0.9916 ± 0.0052` | `0.9936` | `0.9999` | `0.0048` | `2.05 ms` | No |
| GradientBoosting | `1.0000 ± 0.0000` | `1.0000` | `1.0000` | `0.0000` | `0.94 ms` | No |

| 5-Model Benchmark Comparison | Confusion Matrix (Audited Test Set, n=600) |
| :---: | :---: |
| ![Benchmark Comparison](ml/artifacts/benchmark_comparison.png) | ![Confusion Matrix](ml/artifacts/confusion_matrix.png) |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Machine Learning** | Python, scikit-learn, pandas, NumPy, joblib, Matplotlib, Jupyter/Colab notebook |
| **Backend API** | FastAPI, Pydantic v2, SQLAlchemy 2.0, `psycopg` v3, PyJWT, Argon2id (`pwdlib`), Pytest |
| **Database** | PostgreSQL 18 (local dev & Neon/Supabase cloud prod, native `JSONB`) |
| **Frontend** | React 19, Vite 6, TypeScript, Tailwind CSS v4, React Router 7, Recharts, Lucide, Vitest |
| **IoT Simulation** | Wokwi ESP32 (`sketch.ino` + `diagram.json`), hashed `X-Device-Key` authentication |
| **DevOps & CI** | GitHub Actions (`ml-contract`, `backend-test`, `frontend-ci`), Docker, Render Blueprint, Vercel |

---

## Monorepo Structure

```text
greenpulse/
├── .github/workflows/ci.yml   # Automated ML contract, Pytest (Postgres), Vitest & build CI
├── docs/                      # Complete blueprints (PRD, architecture, design, ML, API, progress)
│   └── screenshots/           # Portfolio screenshots captured from the live app
├── ml/                        # Reproducible data audit, 5-model benchmark, notebook & artifacts
├── backend/                   # FastAPI app, SQLAlchemy ORM, hybrid ML engine, Dockerfile & pytest
├── frontend/                  # React + Vite + TypeScript + Tailwind SPA, Vitest & vercel.json
├── iot/wokwi/                 # Ready-to-run Wokwi ESP32 simulation sketch & diagram
├── render.yaml                # Render Blueprint for one-click backend container deployment
└── LICENSE                    # MIT License
```

---

## Local Quick Start

### Prerequisites
- Python **3.12+** (tested on `3.14.5`)
- Node.js **20+** & `npm`
- **PostgreSQL 18** running locally with a database named `greenpulse`

### 1. Backend API (`http://127.0.0.1:8000`)
```bash
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS/Linux:        source .venv/bin/activate
pip install -r backend/requirements.txt

cp backend/.env.example backend/.env
# Edit backend/.env with your local PostgreSQL password and a strong JWT_SECRET_KEY
# Generate a strong secret:
python -c "import secrets; print(secrets.token_urlsafe(48))"

uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```
Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`

### 2. Frontend SPA (`http://localhost:5173`)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### 3. Instant Demo Account
Click **Try Demo Account (1-Click)** on `/login` (or sign in manually):
- **Email**: `demo@greenpulse.app`
- **Password**: `DemoPassword123!`

Includes 3 pre-seeded plants (`Chamomile`, `Sweet Basil`, `Monstera Deliciosa`), 8 realistic readings, and notification alerts.

---

## Testing & Continuous Integration

Run the exact same checks executed by [.github/workflows/ci.yml](.github/workflows/ci.yml):

```bash
# Backend pytest suite (19 tests: auth, CRUD, hybrid ML, calibration, VPD, isolation, IoT)
pytest backend/tests -v

# Frontend unit tests, typecheck & optimized production build
cd frontend
npm run test        # 6 Vitest tests
npm run typecheck   # tsc --noEmit
npm run build       # Code-split Vite production bundle
```

---

## Cloud Deployment Guide (Free-Tier Friendly)

1. **Database — Neon or Supabase (PostgreSQL)**
   - Create a free PostgreSQL database and copy the connection URI (`postgresql://...`).
   - Greenpulse automatically normalizes `postgres://` / `postgresql://` URLs to `postgresql+psycopg://` at startup.
2. **Backend — Render (`render.yaml` + `backend/Dockerfile`)**
   - Connect your GitHub repository in Render as a **Blueprint** (reads `render.yaml` automatically).
   - Set `DATABASE_URL` (from step 1) and `CORS_ORIGINS` (your Vercel URL once step 3 finishes). `JWT_SECRET_KEY` is generated automatically.
   - Verify health check at `https://<your-backend>.onrender.com/api/v1/health`.
3. **Frontend — Vercel (`frontend/vercel.json`)**
   - Import the GitHub repository in Vercel with **Root Directory** set to `frontend`.
   - Set environment variable `VITE_API_BASE_URL=https://<your-backend>.onrender.com/api/v1`.
   - `frontend/vercel.json` handles SPA rewrites so refreshing deep routes never returns 404.

---

## Documentation Blueprint

- [Product Requirements Document (PRD)](docs/prd.md)
- [System Architecture & ADRs](docs/architecture.md)
- [UI/UX Design System & Screen Specs](docs/design.md)
- [ML & Agronomic Hybrid Specification](docs/ml-spec.md)
- [REST API v1 Contract](docs/api-spec.md)
- [Progress & Learning Tracker](docs/progress.md)

---

## Roadmap

- [x] **Phase 0**: Blueprint Documentation & Monorepo Setup
- [x] **Phase 1**: Dataset Audit & Reproducible 5-Model ML Pipeline (`ml/`)
- [x] **Phase 2**: Backend Foundation, PostgreSQL 18 & JWT Auth (`backend/`)
- [x] **Phase 3**: Core API, Hybrid ML Engine & Wokwi ESP32 IoT Ingest
- [x] **Phase 4**: Frontend Foundation & Botanical Auth UI (`frontend/`)
- [x] **Phase 5**: Core Pages, Charts, Simulator, Photos & Live Settings
- [x] **Phase 6**: Automated Testing (Pytest + Vitest) & GitHub Actions CI
- [x] **Phase 7**: Deployment Configs, Screenshots, MIT License & Portfolio README

---

## Dataset Attribution & License

- Kaur, A., Bhatt, D. P., & Raja, L. (2023). *Soil moisture, air temperature, humidity, and motor on/off monitoring data (Version 1)* [Data set]. Mendeley Data.
- Potted plant photos sourced from Unsplash (credits documented in `frontend/src/utils/plantPhotos.ts`).
- Licensed under the [MIT License](LICENSE).
