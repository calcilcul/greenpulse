# Product Requirements Document (PRD) — Greenpulse v2

> **Project**: Greenpulse — Smart Watering AI Decision Support System  
> **Version**: 2.0 (Full-Stack AI Portfolio Upgrade)  
> **Status**: Phase 0 — Planning & Blueprint  
> **Language**: English (product UI, code, and documentation)

---

## 1. Product Vision & Problem Statement

### Vision
Greenpulse v2 is a full-stack AI-assisted plant care decision support system that helps household and urban indoor plant owners know **when** to water each plant — and **why** — using sensor data, a transparent hybrid machine learning engine, and agronomic context (Vapor Pressure Deficit).

### Problem Statement
Household indoor plants (especially *medium-moisture* potted plants) frequently suffer from inconsistent watering schedules. Both underwatering and overwatering cause physiological stress and plant failure, largely due to human error and lack of structured environmental monitoring.

While the original semester 3 academic prototype proved the concept, several critical technical limitations prevented it from being a reliable, production-grade portfolio project. Greenpulse v2 rebuilds the system from scratch to serve two goals:
1. **End-to-end engineering mastery** across ML pipelines, REST APIs, relational databases, authentication, modern React UI, IoT ingestion, automated testing, and cloud deployment.
2. **Portfolio-grade showcase** demonstrating honest ML evaluation, bug-free architecture, real persistence, and interactive live demo accessibility.

---

## 2. Upgrade Comparison: Semester 3 Prototype vs. Greenpulse v2

| Area | Semester 3 Prototype | Greenpulse v2 (Portfolio Upgrade) |
| :--- | :--- | :--- |
| **ML Feature Order** | **Bug**: Colab trained on `["Soil Moisture", "Temperature", "Air Humidity"]`, but `main.py` passed `[soil_temperature, soil_moisture, air_humidity]`. | Locked feature order via `model_metadata.json` contract + automated `pytest` verification. |
| **Sensor Scale** | **Mismatch**: Model trained on raw sensor values (~400–850+), while UI sent `0–100%` values directly (producing meaningless predictions). | Explicit linear **Dry/Wet Calibration** mapping `0–100%` ↔ raw sensor scale via user Settings before inference. |
| **Decision Logic** | Hardcoded `if soil_moisture < 35` overrode the ML model entirely; UI even showed `Confidence: NaN%`. | **True Hybrid Decision Engine**: calibrated ML probability compared against user `Decision Sensitivity`, plus per-plant `min_soil_moisture` emergency guardrail, VPD evaporative stress context, and feature contributions. |
| **ML Experimentation** | Single Logistic Regression run in Colab without recorded side-by-side benchmark metrics or explanation of dataset bias. | Reproducible local pipeline (+ Colab-compatible `.ipynb`) benchmarking **5 algorithms**, honest analysis of `Soil Moisture` dominance vs `Temperature`/`Air Humidity`, and ROC-AUC / F1 / Brier Score evaluation. |
| **Persistence & Auth** | Client-side `localStorage` only; device-specific accounts, unpersisted photos, non-functional SQLite layer on hosting. | **FastAPI + SQLAlchemy + PostgreSQL** (PostgreSQL 18 + pgAdmin locally, Neon/Supabase PostgreSQL in production for 100% dev/prod parity) with hashed passwords, **JWT auth**, and a **1-click Demo Account** seeded with realistic data. |
| **Broken / Static Features** | Edit Plant button non-functional; Settings page static; History summary missing plant name; Notification log incomplete. | All features fully wired end-to-end: Edit/Delete Plant, live Settings impacting inference, trend charts + CSV export in History, and real Notification logs. |
| **IoT Integration** | Disconnected Arduino Uno simulation in Wokwi (manual input only). | **IoT-Ready**: `POST /api/v1/iot/ingest` secured by per-plant `X-Device-Key` + ready-to-run **Wokwi ESP32** project (`iot/wokwi/`), alongside a built-in Web **Quick Sample Simulator**. |
| **Quality & DevOps** | No automated tests, no CI workflow. | `pytest` backend suite, TypeScript typecheck + Vite build, and **GitHub Actions CI**. |

---

## 3. Target Personas

1. **Home Plant Owner (Primary User)**
   - Owns multiple indoor potted plants with medium-moisture needs.
   - Wants simple, trustworthy watering recommendations (*Healthy* vs *Needs Watering*) without interpreting raw sensor voltages or ML math.
2. **Technical Recruiter / Reviewer (Portfolio Visitor)**
   - Opens the live demo from GitHub and wants to evaluate the full app in under 60 seconds without creating an account.
   - Uses the **1-click Demo Account**, explores pre-seeded plants and history charts, runs the Quick Sample Simulator, and reads the honest ML evaluation & architecture docs.
3. **Hobbyist IoT Builder (Optional Advanced User)**
   - Wants to simulate or connect real hardware (ESP32 + soil moisture + DHT22 sensors).
   - Generates a per-plant `X-Device-Key` and streams readings from `iot/wokwi/` straight into the dashboard.

---

## 4. Functional Requirements & Acceptance Criteria

### 4.1 Authentication & Demo Access
- **FR-01 Register**: Users can register with name, email, and password (stored securely hashed). Duplicate emails return `409 Conflict`.
- **FR-02 Login**: Users authenticate via email/password and receive a signed JWT access token.
- **FR-03 1-Click Demo Account**: Login screen provides a **"Try Demo Account"** button that authenticates into a pre-seeded account containing realistic plants, historical readings, and notifications.
- **FR-04 Session Guard**: Protected app routes redirect unauthenticated users to `/login`. Token expiration redirects gracefully with a clear message.

### 4.2 Plant Collection (Pick / Add / Edit / Delete)
- **FR-05 Multi-Plant Support**: Users can create multiple plants with name, scientific name, planted date, growth status, description, notes, `min_soil_moisture` guardrail (%), and optional photo (URL or uploaded image).
- **FR-06 Active Plant Selection (`Pick Plant`)**: Exactly one plant can be active per user session/context at a time, scoping Dashboard, Monitoring, and History views.
- **FR-07 Edit & Delete Plant**: Users can fully update any plant field (fixing the broken semester 3 Edit button) or delete a plant along with its associated readings and notifications after confirmation.
- **FR-08 Per-Plant Device API Key**: Users can generate or rotate a `X-Device-Key` for any plant (plain key shown once upon creation; only hash + prefix stored).

### 4.3 Dashboard
- **FR-09 Active Plant Overview**: Displays the active plant's card, latest sensor snapshot (`soil_moisture_pct`, `temperature_c`, `air_humidity_pct`, `vpd_kpa`), and last reading timestamp.
- **FR-10 AI Watering Recommendation Panel**: Shows prediction status (`Healthy` / `Needs Watering`), calibrated confidence %, decision source badge (`ML Model` vs `Emergency Guardrail`), VPD stress tag (`Low` / `Optimal` / `High`), and top factor explanation.
- **FR-11 Reminders & Empty State**: Surfaces active watering alerts with quick navigation to Monitoring. If no plants exist yet, displays a clear onboarding prompt to add a first plant.

### 4.4 Monitoring & Quick Sample Simulator
- **FR-12 Manual Sensor Input**: Form accepting `soil_moisture_pct` (0–100%), `temperature_c` (-10 to 60 °C), and `air_humidity_pct` (0–100%), persisted via `POST /api/v1/plants/{id}/readings`.
- **FR-13 Quick Sample Simulator**: One-click preset buttons (**Dry Stress**, **Optimal**, **Hot & Humid**) populate realistic values so visitors can immediately test the hybrid AI flow.
- **FR-14 Mark as Watered**: When a reading indicates `Needs Watering`, users can mark it as watered (`PATCH /api/v1/readings/{id}/watered`), automatically logging a confirmation notification.
- **FR-15 Visual Gauge**: Clear donut/radial gauge displaying current soil moisture relative to the plant's minimum guardrail.

### 4.5 Control (Simulation Mode)
- **FR-16 Stateless What-If Testing**: Users can test arbitrary sensor combinations via `POST /api/v1/predict` without polluting the active plant's history.
- **FR-17 Transparent Inspection**: Displays raw mapped sensor value, ML probability, active decision sensitivity threshold, VPD calculation, guardrail check result, and feature contributions.
- **FR-18 Optional Save to History**: Explicit button lets the user persist a simulated scenario to the active plant's history when desired.

### 4.6 History & Analytics
- **FR-19 Scoped History Table**: Displays time-ordered readings strictly for the active plant, including the plant name in the summary panel (fixing the semester 3 omission).
- **FR-20 Sensor Filters & Summary Stats**: Filter chips for `All`, `Soil Moisture`, `Temperature`, `Air Humidity`, plus summary aggregates (total readings, watering events, average moisture, latest decision).
- **FR-21 Trend Chart**: Interactive line/area chart plotting historical moisture, temperature, humidity, and guardrail reference line over time.
- **FR-22 CSV Export**: Download the active plant's filtered reading history as a clean `.csv` file.

### 4.7 Settings (Live Calibration & Sensitivity)
- **FR-23 Sensor Calibration**: Configurable `dry_soil_value` (raw ADC at 0% moisture) and `wet_soil_value` (raw ADC at 100% moisture) with validation preventing equal values.
- **FR-24 Decision Sensitivity**: Selectable presets (`conservative` = 0.35, `balanced` = 0.50, `aggressive` = 0.65 probability threshold) controlling how readily the ML model recommends watering.
- **FR-25 Default Moisture Threshold**: Default `min_soil_moisture` (%) suggested when adding new plants.
- **FR-26 Live Preview & Reset**: Saving updates backend inference immediately; Preview panel displays how the latest reading would be evaluated under the current settings. Reset restores metadata defaults.

### 4.8 Notifications & Profile
- **FR-27 Notification Log**: Records watering alerts, guardrail triggers, watered confirmations, and IoT ingest events. Supports unread badge count, mark-single-read, and mark-all-read.
- **FR-28 User Profile**: View and edit display name, avatar, bio, country, city, and phone number stored in the backend database.

### 4.9 IoT Ingest (Wokwi ESP32)
- **FR-29 External Sensor Ingestion**: `POST /api/v1/iot/ingest` accepts authenticated payloads (`X-Device-Key`) containing either raw ADC `soil_moisture_raw` or `soil_moisture_pct`, plus `temperature_c` and `air_humidity_pct`.
- **FR-30 Automatic Pipeline**: Ingested readings run through the exact same calibration + ML + VPD + guardrail pipeline, persist to `sensor_readings` with `source="wokwi_iot"`, and trigger notifications when watering is needed.

---

## 5. Non-Functional Requirements

| Category | Requirement |
| :--- | :--- |
| **Usability & Responsiveness** | Full mobile (390px) and desktop (1440px+) support with accessible contrast (WCAG AA minimum 4.5:1 for body text) and clear loading/empty/error states. |
| **Security** | Password hashing (Argon2/bcrypt), signed JWT tokens with expiration, hashed IoT device keys, parameterized ORM queries, and strict per-user resource ownership checks. |
| **Reliability & Testing** | Automated `pytest` coverage for ML contract, calibration math, VPD calculation, hybrid guardrail logic, auth, and CRUD endpoints; clean TypeScript build. |
| **Reproducibility** | Single command ML training pipeline generating versioned model artifacts + metadata JSON. |
| **Performance** | Local/server inference latency < 50 ms per request; lightweight model loaded once at FastAPI startup. |
| **Maintainability** | Clear layered separation (`api/` → `services/` → `db/`), typed frontend API client, and Conventional Commits history. |

---

## 6. Out of Scope (v2)
- Direct physical relay/water pump actuation in production.
- Multi-species ML models trained on plant-specific agronomic datasets (documented as future work).
- Real-time WebSocket push streaming (polling/refresh is sufficient for v2).
- Multi-tenant billing or email verification SMTP flows.
