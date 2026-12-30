# Project Progress & Learning Tracker — Greenpulse v2

> Track every phase from Phase 0 setup through Phase 7 live deployment.  
> Update this file at the end of each phase before committing.

---

## Status Dashboard

| Phase | Title | Status | Target Commit |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Blueprint Documentation & Monorepo Setup | Completed | `chore: initialize greenpulse monorepo and project documentation` |
| **Phase 1** | Dataset & Reproducible ML Pipeline (`ml/`) | Completed | `feat(ml): build reproducible 5-model benchmark and hybrid model artifacts` |
| **Phase 2** | Backend Foundation, Database & JWT Auth (`backend/`) | Completed | `feat(api): add postgresql schema, jwt auth, and demo seeder` |
| **Phase 3** | Backend Core API, Hybrid ML Engine & IoT Ingest (`backend/`, `iot/`) | Completed | `feat(api): implement plants, hybrid inference, settings, and iot ingest` |
| **Phase 4** | Frontend Foundation & Auth UI (`frontend/`) | Completed | `feat(web): scaffold react app shell and figma-aligned auth ui` |
| **Phase 5** | Frontend Core Pages, Charts & Simulator (`frontend/`) | Completed | `feat(web): implement all core pages, charts, simulator, and live settings` |
| **Phase 6** | Automated Testing & GitHub Actions CI | Completed | `test: add backend pytest suite and github actions ci` |
| **Phase 7** | Live Deployment & Portfolio README Polish | Completed | `docs: finalize portfolio readme, screenshots, and deployment config` |

---

## Phase Checklists & Learning Objectives

### Phase 0 — Blueprint Documentation & Monorepo Setup
- [x] Agree on full-stack upgrade scope, tech stack, hybrid ML design, and Wokwi ESP32 integration
- [x] Create 6 blueprint documents in `docs/` (`prd.md`, `architecture.md`, `design.md`, `ml-spec.md`, `api-spec.md`, `progress.md`)
- [x] Create root `README.md`, `.gitignore`, and monorepo directory scaffold (`.gitkeep`)
- [x] Initialize Git repository (`main` branch)
- [ ] User reviews docs and makes the first Git commit
- **What you learn**: Monorepo organization, documentation-driven development, ADRs, and Conventional Commits.

### Phase 1 — Dataset & Reproducible ML Pipeline (`ml/`)
- [x] Fetch / validate Mendeley dataset (`3,000` rows, SHA-256 verified)
- [x] Run EDA (scale direction `lower_is_drier`, class balance, feature correlations, VPD profile, threshold analysis)
- [x] Benchmark 5 algorithms (Logistic Regression, Decision Tree, Random Forest, SVM RBF calibrated, Gradient Boosting) with Stratified 5-Fold CV
- [x] Record Accuracy, Balanced Accuracy, Precision, Recall, F1, ROC-AUC, Brier Score, and latency
- [x] Export `ml/artifacts/greenpulse_model.joblib`, `model_metadata.json`, `confusion_matrix.png`, and `benchmark_comparison.png`
- [x] Generate Colab-compatible notebook in `ml/notebooks/greenpulse_ml_benchmark.ipynb`
- **What you learn**: Preventing data leakage, interpreting feature dominance honestly, probability calibration, and packaging ML artifacts for production.

### Phase 2 — Backend Foundation, Database & JWT Auth (`backend/`)
- [x] Configure Python virtual environment & `backend/requirements.txt` (FastAPI, SQLAlchemy 2.0, `psycopg` v3, PyJWT, Argon2)
- [x] Set up FastAPI app structure, Pydantic `BaseSettings` config (`backend/.env.example`), and SQLAlchemy + `psycopg` v3 targeting local **PostgreSQL 18** (`greenpulse`, managed via pgAdmin)
- [x] Implement 5 ORM models (`users`, `user_settings`, `plants`, `sensor_readings` with native `JSONB`, `notifications`)
- [x] Implement Argon2 password hashing, HS256 JWT tokens, IoT device key hashing, and Auth routes (`/register`, `/login`, `/demo`, `/me`)
- [x] Add idempotent startup Demo Account seeder (3 plants, 8 realistic readings, 3 notifications)
- [x] Verify Phase 2 with `pytest` (`8/8` passed) and PostgreSQL DDL compilation
- [x] Verify live local **PostgreSQL 18.4** connection (`SELECT 1`, all 5 tables & Demo Account created)
- **What you learn**: Relational schema design, secure password hashing, JWT authentication, and FastAPI dependency injection.

### Phase 3 — Backend Core API, Hybrid ML Engine & IoT Ingest
- [x] Build `calibration.py`, `vpd.py`, `inference.py`, and `notifications.py` matching `docs/ml-spec.md`
- [x] Implement full Plant CRUD (`/plants`, edit, delete + fallback active promotion, activate, `device-key`)
- [x] Implement `/predict` (stateless simulation), `/plants/{id}/readings`, `/readings/{id}/watered`, and CSV export
- [x] Implement `/settings` (with live calibration & latest-reading preview), `/profile`, and `/notifications`
- [x] Implement `POST /api/v1/iot/ingest` (`X-Device-Key` auth) + Wokwi ESP32 sketch (`iot/wokwi/sketch.ino`, `diagram.json`, `README.md`)
- [x] Verify Phase 2 + Phase 3 with `pytest` (`13/13` passed) and live PostgreSQL 18.4 check
- **What you learn**: Layered REST API architecture, serving ML models in production, API-key hashing for IoT, and transactional side effects.

### Phase 4 — Frontend Foundation & Auth UI (`frontend/`)
- [x] Scaffold React + Vite + TypeScript + Tailwind CSS v4 + React Router + Lucide + Recharts
- [x] Sync `docs/design.md` and define botanical green tokens inspired by user's Figma & Donezo reference
- [x] Build typed API services (`services/`), `types/api.ts`, `AuthContext`, `ActivePlantContext`, and `ProtectedRoute`
- [x] Build responsive floating App Shell (`Sidebar` with vertical green active strip + mobile drawer, `TopBar` with search, history, unread notification bell, user menu)
- [x] Build dark botanical **Login** (organic notched quote card + **Try Demo Account 1-Click**), **Sign Up**, and live **Dashboard** preview wired to PostgreSQL 18
- [x] Verify `npm.cmd run typecheck` & `npm.cmd run build` (`0` errors, clean `3.47s` bundle)
- **What you learn**: TypeScript API typing, SPA routing, React Context auth flows, and responsive layout design.

### Phase 5 — Frontend Core Pages, Charts & Simulator (`frontend/`)
- [x] Dashboard redesigned into full-width 2-row tall Donezo + Figma Bento (4 KPI tiles + 3 balanced columns)
- [x] Pick Plant dark emerald gradient cards + Add/Edit Plant form + IoT Device Key modal + Delete modal
- [x] Monitoring (Recharts radial moisture gauge, clickable KPI cards, Quick Sample Simulator, Mark as Watered)
- [x] Dedicated Sensor Detail Area Charts (`/monitoring/:metric`) with dark emerald header delta tables
- [x] Control / AI Simulation Mode (interactive sliders, ML probability vs threshold bar, guardrail, VPD, feature contributions)
- [x] History (source filter pills, trend chart, dark emerald header table, summary panel with plant name, CSV export)
- [x] Settings (vertical pill tabs: Calibration & AI + live preview, IoT Device Keys, Model & System Info)
- [x] Notifications feed, Profile editor, and Help + Wokwi ESP32 guide
- [x] Verify `npm.cmd run typecheck` & `npm.cmd run build` (`0` errors, clean `6.17s` bundle)
- **What you learn**: Data visualization, reusable state/form patterns, empty/loading/error UX, and end-to-end integration.

### Phase 6 — Automated Testing & GitHub Actions CI
- [x] Backend `pytest` suite (feature order contract, calibration math, VPD, guardrail, auth, CRUD, IoT ingest)
- [x] Frontend `tsc --noEmit` & `npm run build` verification + visual browser review
- [x] Add `.github/workflows/ci.yml` for automated push/PR checks
- **What you learn**: Writing high-signal automated tests and setting up CI pipelines.

### Phase 7 — Live Deployment & Portfolio README Polish
- [x] Prepare production configs for PostgreSQL (Neon/Supabase), FastAPI (`backend/Dockerfile`, `render.yaml`), and React SPA (`frontend/vercel.json`)
- [ ] Push to GitHub and connect live cloud URLs (Neon/Supabase + Render + Vercel)
- [x] Capture clean screenshots for `docs/screenshots/` and finalize root `README.md` case study + MIT `LICENSE`
- **What you learn**: Production environment variables, CORS hardening, cloud deployment, and technical storytelling.

---

## Decision & Learning Log

### 2026-12-26 — Phase 0: Blueprint & Kickoff
- Analyzed the full 44-page semester 3 report and 15 Google Colab screenshots.
- Identified 5 critical upgrade opportunities: swapped feature order bug in `main.py`, raw vs percentage scale mismatch, hardcoded `if soil_moisture < 35` override masking ML, `localStorage` persistence limitations, and inactive UI controls (Edit Plant, Settings, plant name in History).
- Documented honest insight about the Mendeley dataset: Logistic Regression reached ~99.83% accuracy mainly from `Soil Moisture` (`coef = -9.8747`), while `Temperature` (`0.0012`) and `Air Humidity` (`-0.0155`) were nearly ignored. Planned 5-model benchmark + VPD agronomic layer to add real value.
- Scaffolded monorepo layout and initialized all 6 English specification documents in `docs/`.

### 2026-12-26 — Database Decision Update (PostgreSQL 18 Local Dev)
- Switched local development database from SQLite to **PostgreSQL 18** (`postgresql-x64-18`, already running on Windows with pgAdmin) using SQLAlchemy + `psycopg` v3 driver for **100% dev/prod parity** with managed PostgreSQL (Neon/Supabase) in production.
- Synced `docs/architecture.md` (diagram, deployment section, ADR-003), `docs/prd.md`, `docs/progress.md`, and `README.md`.

### 2026-12-26 — Phase 1: Reproducible 5-Model ML Benchmark Completed
- Verified the original Mendeley dataset (`3,000` rows, 0 nulls, 0 duplicates, SHA-256 matched `30021b...803d`).
- Diagnosed real dataset signal: `Pearson r` with `Pump Data` is `Soil Moisture: -0.8546`, `Temperature: +0.0049`, `Air Humidity: +0.0012`. Recommended calibration anchors derived from p01/p99: `Dry = 320.0`, `Wet = 980.0`.
- Benchmarked 5 models via Stratified 5-Fold CV + held-out test (`n=600`). Selected `LogisticRegression` (1,738 bytes, CV BalAcc `0.9971 ± 0.0017`, Test F1 `0.9984`, ROC-AUC `1.0000`, Brier `0.0085`, latency `0.935 ms`) for smooth calibrated probabilities, transparency, and exact log-odds attribution matching the original Colab weights (`-9.8747`, `+0.0012`, `-0.0155`, intercept `+1.0345`).
- Verified calibrated inference end-to-end with zero warnings (`python -W error`): `20% → P=1.0000`, `50% → P=0.8381`, `80% → P=0.0001`.
- Exported versioned artifacts to `ml/artifacts/` and Colab-compatible notebook to `ml/notebooks/greenpulse_ml_benchmark.ipynb`.

### 2026-12-26 — Phase 1.5: Data Quality Audit & Raw/Audited Separation (Bronze → Silver)
- Organized `ml/data/` and Google Drive `greenpulse/dataset/` into **`raw/`** (untouched original Mendeley CSV, `3,000` rows) and **`audited/`** (`2,998` clean rows + `quarantined_anomalies.csv` + `data_audit_report.json`).
- Built `ml/src/audit_data.py`: quarantined **2** severe label-noise rows (`row[30]`, `row[33]`) where `Pump Data = 0` despite dry soil (`395.47` and `462.16`).
- Verified excess kurtosis near `-1.2` across all features (`-1.128`, `-1.166`, `-1.183`), confirming near-uniform distributions and justifying VPD + plant-specific guardrails.
- Overlap dropped from **`1,285` rows → `0` rows** after quarantine; retrained `LogisticRegression` improved **CV Balanced Acc `0.9971 → 0.9984`** and **Brier Score `0.0085 → 0.0075`**, while `DecisionTree`, `RandomForest`, and `GradientBoosting` reached `1.0000` CV BalAcc.
- Synced updated artifacts, docs, and raw/audited dataset layout to Google Drive.

### 2026-12-26 — Phase 2: Backend Foundation, PostgreSQL 18 ORM & JWT Auth
- Installed FastAPI, SQLAlchemy 2.1, `psycopg` v3, `pydantic-settings`, `PyJWT`, `pwdlib[argon2]`, and `pytest` into shared root `.venv` (Python 3.14.5).
- Built all 5 ORM tables matching `docs/architecture.md` using SQLAlchemy 2.0 `Mapped[]` syntax and PostgreSQL native `JSONB` (with JSON fallback for isolated SQLite tests).
- Verified clean PostgreSQL DDL generation and passed `8/8` tests in `backend/tests/test_auth_phase2.py` covering `/health`, `/auth/register`, duplicate `409`, `/auth/login`, `/auth/me` Bearer protection, idempotent `/auth/demo` seeding, and IoT device key hashing.

### 2026-12-26 — Phase 3: Core API, True Hybrid ML Engine & Wokwi ESP32 IoT Ingest
- Built modular service layer (`calibration.py`, `vpd.py`, `inference.py`, `notifications.py`) separating ML inference, sensor calibration, VPD agronomic context, and emergency plant guardrails cleanly.
- Implemented all remaining `/api/v1` endpoints: `/profile`, `/settings` (+ `/reset` & live preview), full `/plants` CRUD (+ activate & `device-key`), stateless `/predict`, persisted `/plants/{id}/readings` (+ CSV export & `/watered`), `/notifications`, and `POST /api/v1/iot/ingest` (`X-Device-Key`).
- Added ready-to-run Wokwi ESP32 simulation (`iot/wokwi/sketch.ino`, `diagram.json`, `README.md`).
- Full test suite passed (`13/13` in `6.21s`); live PostgreSQL **18.4** connectivity verified (`notifications`, `plants`, `sensor_readings`, `user_settings`, `users`).

### 2026-12-26 — Phase 4: Frontend Foundation, Figma + Donezo App Shell & Auth UI
- Adopted clean React folder structure (`public/`, `src/{assets, components/{ui, layout, common}, context, hooks, pages, routes, services, types, utils}`).
- Aligned visual system to user's Figma screens with Donezo polish (floating `rounded-3xl` cards on `#F5F6F5`, droplet-ECG `greenpulse` SVG logo, vertical emerald active strip in Sidebar, dark forest notched showcase panel on Login/SignUp).
- Wired typed API client, `AuthContext` (+ 1-click Demo login), `ActivePlantContext` (+ unread badge count), and live `DashboardPage` to FastAPI + PostgreSQL 18.
- Verified zero TypeScript errors (`tsc --noEmit`) and clean production build (`vite build` in `3.47s`).

### 2026-12-30 — Phase 5: Complete Core Frontend Pages, Charts, Simulator & Live Settings
- Applied user visual feedback: removed fixed `max-w` gaps for fluid full-width layout, switched all panels to borderless 3D floating tiles with layered shadows, added multi-stop emerald gradients, and upgraded Dashboard to a tall 2-row Donezo + Figma Bento layout.
- Built shared `Modal`, `SensorAreaChart` (Recharts gradient area + guardrail line), and `MoistureDonutGauge`.
- Wired all 11 authenticated routes to live FastAPI + PostgreSQL 18 endpoints: `PickPlantPage`, `PlantFormPage`, `MonitoringPage`, `SensorDetailPage`, `ControlPage`, `HistoryPage`, `SettingsPage`, `NotificationsPage`, `ProfilePage`, and `HelpPage`.
- Verified `npm.cmd run typecheck` and `npm.cmd run build` passed with **0 errors** (`2,059` modules built in `6.17s`).

### 2026-12-31 — Phase 6: Automated Testing, Bundle Optimization & GitHub Actions CI
- Added `backend/tests/test_ml_and_edge_cases_phase6.py` covering ML artifact & feature-order contract, bidirectional/inverted calibration math, Tetens VPD zones & clamping, `conservative`/`balanced`/`aggressive` sensitivity presets, emergency guardrail override transparency, cross-user resource isolation (`404`), and demo seed photo backfill.
- Installed **Vitest** in `frontend/` and added `frontend/src/utils/format.test.ts` (`6/6` tests passing in `250ms`) covering `computeVpdFromInputs`, `formatConfidence`, `getInitials`, `formatDate`, and `formatRelativeTime`.
- Configured Rollup `manualChunks` in `frontend/vite.config.ts` (`react-vendor`, `charts-vendor`, `icons-vendor`), eliminating the `> 500 kB` Vite chunk warning (`dist/assets/index-*.js` reduced from `867.90 kB` to `360.51 kB`, built in `3.58s`).
- Created `.github/workflows/ci.yml` with 3 parallel jobs on `push`/`pull_request` to `main`: `ml-contract` (zero-warning feature-order check), `backend-test` (PostgreSQL 16 service container + demo seed + `pytest`), and `frontend-ci` (`npm ci`, `test`, `typecheck`, `build`).
- Verified full local suite: **`19 passed` in pytest** (`5.60s`), **`6/6` passed in Vitest**, `typecheck` exit `0`, and `vite build` exit `0`.

### 2026-12-31 — Phase 7: Deployment Readiness, Screenshots, License & Portfolio README
- Added production deployment configs: `frontend/vercel.json` (SPA rewrites), `backend/Dockerfile` (non-root Python 3.12-slim container bundling `backend/` + `ml/artifacts/`), `.dockerignore`, `render.yaml` (Render Blueprint with `/api/v1/health` check), and MIT `LICENSE`.
- Captured 5 clean 1440×900 desktop screenshots from the live Demo Account into `docs/screenshots/` (`dashboard.png`, `pick-plant.png`, `monitoring.png`, `simulator.png`, `profile.png`) with real Unsplash plant photos and Recharts visualizations.
- Rewrote root `README.md` into a recruiter-ready case study featuring status/test badges, screenshot gallery, Semester 3→v2 upgrades table, Mermaid architecture diagram, Bronze→Silver audit & 5-model benchmark table, Local Quick Start, Testing/CI commands, and 3-step Neon + Render + Vercel cloud deployment guide.
- Audited tracked files and Git history: confirmed zero `.env`, API keys, or personal data leaked. Ready for GitHub push & cloud deployment.
