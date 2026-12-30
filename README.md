# Greenpulse v2 — Smart Watering AI Decision Support System

> A full-stack AI & IoT-ready plant care platform rebuilt from scratch — upgrading an academic semester 3 prototype into a reproducible, tested, production-ready portfolio project.

![Status](https://img.shields.io/badge/Status-Phase%200%20Blueprint-0F5132)
![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-Vite%20%2B%20TypeScript-61DAFB?logo=react&logoColor=black)
![scikit-learn](https://img.shields.io/badge/ML-scikit--learn-F7931E?logo=scikitlearn&logoColor=white)

---

## Overview

Greenpulse helps household indoor plant owners make consistent, data-driven watering decisions. Instead of relying on guesswork or opaque thresholds, it combines:
1. **Sensor Calibration Mapping** (`0–100%` ↔ raw capacitive sensor readings via user Settings).
2. **Versioned Machine Learning Inference** (benchmarked across 5 classifiers on the Mendeley *Kaur, Bhatt, & Raja, 2023* dataset).
3. **Agronomic Context (VPD)** — *Vapor Pressure Deficit* calculated from temperature and air humidity to highlight evaporative stress honestly.
4. **Plant-Specific Safety Guardrails** — transparent distinction between pure ML decisions and emergency `min_soil_moisture` overrides.
5. **IoT Readiness** — authenticated `POST /api/v1/iot/ingest` endpoint paired with a ready-to-run **Wokwi ESP32** simulation, plus a built-in Web **Quick Sample Simulator**.

---

## Engineering Upgrades (Academic Prototype → v2)

| Problem in Semester 3 Prototype | Greenpulse v2 Fix |
| :--- | :--- |
| Swapped ML feature order in `main.py` (`[temp, moisture, humidity]` vs `[moisture, temp, humidity]`) | Locked feature contract in `model_metadata.json` + automated `pytest` verification |
| Raw ADC vs percentage scale mismatch at inference | Bidirectional Dry/Wet sensor calibration layer configurable in **Settings** |
| Hardcoded `if moisture < 35` override masking ML (`Confidence: NaN%`) | **True Hybrid Decision Engine** returning ML probability, sensitivity check, guardrail status, VPD, and feature contributions |
| Single Colab model without addressing dataset feature bias | Reproducible 5-model benchmark with honest analysis of `Soil Moisture` dominance vs `Temperature`/`Air Humidity` |
| Client-side `localStorage` only; broken Edit Plant & static Settings | **FastAPI + SQLAlchemy + PostgreSQL 18** (local dev + cloud prod, 100% parity), JWT auth, 1-click Demo Account, and all features wired end-to-end |
| Disconnected Arduino Uno simulation | **ESP32 Wokwi** simulation (`iot/wokwi/`) pushing authenticated telemetry to `/api/v1/iot/ingest` |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Machine Learning** | Python, scikit-learn, pandas, NumPy, joblib, Matplotlib, Jupyter/Colab-compatible notebook |
| **Backend API** | FastAPI, Pydantic v2, SQLAlchemy + `psycopg` v3 (PostgreSQL 18 local dev & cloud prod), JWT Auth, Pytest |
| **Frontend** | React, Vite, TypeScript, Tailwind CSS, React Router, Recharts |
| **IoT Simulation** | Wokwi ESP32 (`sketch.ino` + `diagram.json`), `X-Device-Key` authentication |
| **DevOps & Docs** | GitHub Actions CI, Conventional Commits, Mermaid diagrams |

---

## Monorepo Structure

```text
greenpulse/
├── .github/workflows/   # CI workflow (added in Phase 6)
├── docs/                # Complete engineering & design blueprints
├── ml/                  # Reproducible ML pipeline, notebooks & versioned artifacts
├── backend/             # FastAPI app, ORM models, hybrid inference & pytest suite
├── frontend/            # React + Vite + TypeScript + Tailwind SPA
└── iot/wokwi/           # Bonus ESP32 Wokwi simulation project
```

---

## Documentation Blueprint

Start here to understand the product, architecture, ML methodology, and roadmap:

- [Product Requirements Document (PRD)](docs/prd.md)
- [System Architecture & ADRs](docs/architecture.md)
- [UI/UX Design System & Screen Specs](docs/design.md)
- [ML & Agronomic Hybrid Specification](docs/ml-spec.md)
- [REST API v1 Contract](docs/api-spec.md)
- [Progress & Learning Tracker](docs/progress.md)

---

## Roadmap

- [x] **Phase 0**: Blueprint Documentation & Monorepo Setup
- [ ] **Phase 1**: Dataset & Reproducible ML Pipeline (`ml/`)
- [ ] **Phase 2**: Backend Foundation, Database & JWT Auth (`backend/`)
- [ ] **Phase 3**: Backend Core API, Hybrid ML Engine & IoT Ingest
- [ ] **Phase 4**: Frontend Foundation & Auth UI (`frontend/`)
- [ ] **Phase 5**: Frontend Core Pages, Charts & Simulator
- [ ] **Phase 6**: Automated Testing & GitHub Actions CI
- [ ] **Phase 7**: Live Deployment & Portfolio Polish

---

## Dataset Attribution

- Kaur, A., Bhatt, D. P., & Raja, L. (2023). *Soil moisture, air temperature, humidity, and motor on/off monitoring data (Version 1)* [Data set]. Mendeley Data.
