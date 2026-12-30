# Project Progress & Learning Tracker — Greenpulse v2

> Track every phase from Phase 0 setup through Phase 7 live deployment.  
> Update this file at the end of each phase before committing.

---

## Status Dashboard

| Phase | Title | Status | Target Commit |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Blueprint Documentation & Monorepo Setup | Completed | `chore: initialize greenpulse monorepo and project documentation` |
| **Phase 1** | Dataset & Reproducible ML Pipeline (`ml/`) | Completed | `feat(ml): build reproducible 5-model benchmark and hybrid model artifacts` |
| **Phase 2** | Backend Foundation, Database & JWT Auth (`backend/`) | Not Started | `feat(api): add database schema, jwt auth, and demo seeder` |
| **Phase 3** | Backend Core API, Hybrid ML Engine & IoT Ingest (`backend/`, `iot/`) | Not Started | `feat(api): implement plants, hybrid inference, settings, and iot ingest` |
| **Phase 4** | Frontend Foundation & Auth UI (`frontend/`) | Not Started | `feat(web): scaffold react app shell and auth pages` |
| **Phase 5** | Frontend Core Pages, Charts & Simulator (`frontend/`) | Not Started | `feat(web): implement dashboard, monitoring, history, and settings` |
| **Phase 6** | Automated Testing & GitHub Actions CI | Not Started | `test: add backend pytest suite and github actions ci` |
| **Phase 7** | Live Deployment & Portfolio README Polish | Not Started | `docs: finalize portfolio readme, screenshots, and deployment config` |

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
- [ ] Configure Python virtual environment & `requirements.txt`
- [ ] Set up FastAPI app structure, Pydantic `BaseSettings` config, and SQLAlchemy + `psycopg` v3 connected to local **PostgreSQL 18** database (`greenpulse`, managed via pgAdmin)
- [ ] Implement 5 ORM models (`users`, `user_settings`, `plants`, `sensor_readings`, `notifications`)
- [ ] Implement password hashing, JWT tokens, and Auth routes (`/register`, `/login`, `/demo`, `/me`)
- [ ] Add startup Demo Account seeder with realistic plants, readings, and notifications
- **What you learn**: Relational schema design, secure password hashing, JWT authentication, and FastAPI dependency injection.

### Phase 3 — Backend Core API, Hybrid ML Engine & IoT Ingest
- [ ] Build `calibration.py`, `vpd.py`, and `inference.py` matching `docs/ml-spec.md`
- [ ] Implement full Plant CRUD (`/plants`, edit, delete, activate, `device-key`)
- [ ] Implement `/predict`, `/plants/{id}/readings`, `/readings/{id}/watered`, and CSV export
- [ ] Implement `/settings`, `/profile`, and `/notifications`
- [ ] Implement `POST /api/v1/iot/ingest` + Wokwi ESP32 sketch (`iot/wokwi/sketch.ino` + `diagram.json`)
- **What you learn**: Layered REST API architecture, serving ML models in production, API-key hashing for IoT, and transactional side effects.

### Phase 4 — Frontend Foundation & Auth UI (`frontend/`)
- [ ] Scaffold React + Vite + TypeScript + Tailwind CSS + React Router
- [ ] Define botanical green design tokens in Tailwind config/CSS from `docs/design.md`
- [ ] Build typed API client, `AuthContext`, `ActivePlantContext`, and Protected Route guard
- [ ] Build responsive App Shell (desktop sidebar, mobile drawer, top bar)
- [ ] Build dark forest **Login** (with **Try Demo Account** button) and **Sign Up** pages
- **What you learn**: TypeScript API typing, SPA routing, React Context auth flows, and responsive layout design.

### Phase 5 — Frontend Core Pages, Charts & Simulator (`frontend/`)
- [ ] Dashboard (active plant card, KPI tiles, reminders, AI recommendation panel)
- [ ] Pick Plant grid + Add/Edit Plant form + Device Key modal + Delete modal
- [ ] Monitoring (moisture gauge, Quick Sample Simulator, Mark as Watered)
- [ ] Control / Simulation Mode (transparent hybrid ML + VPD + feature contribution inspector)
- [ ] History (filter pills, trend chart, summary panel with plant name, CSV export)
- [ ] Settings (live Dry/Wet calibration preview, sensitivity cards, reset defaults)
- [ ] Notifications feed & Profile editor
- **What you learn**: Data visualization, reusable state/form patterns, empty/loading/error UX, and end-to-end integration.

### Phase 6 — Automated Testing & GitHub Actions CI
- [ ] Backend `pytest` suite (feature order contract, calibration math, VPD, guardrail, auth, CRUD, IoT ingest)
- [ ] Frontend `tsc --noEmit` & `npm run build` verification + visual browser review
- [ ] Add `.github/workflows/ci.yml` for automated push/PR checks
- **What you learn**: Writing high-signal automated tests and setting up CI pipelines.

### Phase 7 — Live Deployment & Portfolio README Polish
- [ ] Deploy PostgreSQL (Neon/Supabase), FastAPI (Render/Railway), and React SPA (Vercel)
- [ ] Verify end-to-end live demo including 1-click Demo Account
- [ ] Capture clean screenshots for `docs/screenshots/` and finalize root `README.md` case study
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
