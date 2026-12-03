<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/banner-dark.svg">
  <img alt="PowerTrack: AI-powered electricity monitoring, prediction and savings." src="docs/brand/banner-light.svg" width="100%">
</picture>

**A hybrid IoT + web + ML project for home energy.** An ESP32 reads voltage, current and power from a PZEM-004T sensor and sends it to a Node.js API; a Python ML service predicts usage and flags abnormal draw, and a React dashboard shows live readings, estimated bills and recommendations — with optional relay control back to the device.

![ESP32: IoT](https://img.shields.io/badge/ESP32-IoT-1F1214?logo=espressif) ![Node.js: Express](https://img.shields.io/badge/Node.js-Express-1F1214?logo=nodedotjs) ![React: Vite](https://img.shields.io/badge/React-Vite-1F1214?logo=react) ![PostgreSQL: Supabase](https://img.shields.io/badge/PostgreSQL-Supabase-1F1214?logo=postgresql) ![Python: ML service](https://img.shields.io/badge/Python-ML%20service-1F1214?logo=python)

|  |  |
| --- | --- |
| **Project plan** | [docs/powertrack-overview.md](docs/powertrack-overview.md) |
| **Simulator** | [wokwi-powertrack/](wokwi-powertrack) (Wokwi ESP32 sketch) |
| **Repository** | https://github.com/Turjo101365/powertrack |

**Contents:** [In 30 seconds](#in-30-seconds) · [How it works](#how-it-works) · [Tech stack](#tech-stack) · [Quick start](#quick-start) · [Project structure](#project-structure) · [Limitations](#limitations) · [Team](#team)

## In 30 seconds

- **The problem.** Households only see electricity use when the bill arrives, with no warning about waste or faulty appliances.
- **What we built.** Sensor → ESP32 → API → database → ML service → dashboard, with a Wokwi simulation of the hardware.
- **How we use AI.** A FastAPI service with predict and train endpoints; training uses a RandomForestRegressor on hourly aggregates.
- **Where it stands.** Showcase build for a CSE carnival. The ML model starts as a heuristic until enough history exists.

## How it works

```mermaid
flowchart LR
  S["PZEM-004T sensor"] --> E["ESP32<br/>Wi-Fi HTTP"]
  E --> A["Node.js API"]
  A --> DB[("PostgreSQL")]
  A --> M["Python ML service<br/>predict · anomaly"]
  A --> D["React dashboard<br/>usage · bill · alerts"]
  D -.->|"optional"| R["Relay control"]
```

## Tech stack

| Layer | Technology |
| --- | --- |
| Hardware | ESP32, PZEM-004T, relay (Wokwi simulation in `wokwi-powertrack/`) |
| Backend | Node.js, Express, pg, ngrok tunnel |
| ML | Python, FastAPI, scikit-learn |
| Frontend | React, Vite |

## Quick start

```bash
cd backend && npm install && node index.js            # API (set DB credentials in .env)
cd backend/ml_service && pip install -r requirements.txt && python -m uvicorn app:app --port 8000
cd frontend && npm install && npm run dev
```

## Project structure

```text
backend/            Node.js API, schema (db_schema.sql), simulator (simulate.js)
backend/ml_service/ FastAPI predict / train service
frontend/           React dashboard
wokwi-powertrack/   ESP32 sketch and Wokwi diagram
docs/               overview and phased plan
```

## Limitations

- The ML training script is a placeholder until enough hourly history is collected.
- Relay control is optional and not enabled by default.

## Team

| Name | Role | GitHub |
| --- | --- | --- |
| Tanmoy Chowdhury Turjo | Contributor | [@Turjo101365](https://github.com/Turjo101365) |

## Licence

No licence file has been added yet; all rights reserved by the authors until one is.

---

<p align="center"><sub>Part of <a href="https://github.com/Turjo101365">Tanmoy Chowdhury Turjo</a>’s portfolio · <a href="https://turjo-portfolio.onrender.com">turjo-portfolio.onrender.com</a></sub></p>
