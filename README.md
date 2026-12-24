<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/banner-dark.svg?v=2">
    <img alt="PowerTrack: AI-powered electricity monitoring, prediction and savings." src="docs/brand/banner-light.svg?v=2" width="100%">
  </picture>
</p>

<h1 align="center">PowerTrack</h1>

<p align="center">Electricity monitoring, prediction and savings for a home: an ESP32 sensor node, a Node.js API, a Python ML service and a React dashboard</p>

<p align="center">
  <img src="https://img.shields.io/badge/ESP32-PZEM--004T-E7352C?logo=espressif&logoColor=white" alt="ESP32 and PZEM-004T">
  <img src="https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white" alt="Node.js and Express">
  <img src="https://img.shields.io/badge/PostgreSQL-Supabase-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL and Supabase">
  <img src="https://img.shields.io/badge/FastAPI-ML%20service-009688?logo=fastapi&logoColor=white" alt="FastAPI ML service">
  <img src="https://img.shields.io/badge/scikit--learn-RandomForest-F7931E?logo=scikitlearn&logoColor=white" alt="scikit-learn">
  <img src="https://img.shields.io/badge/React-Vite-20232A?logo=react&logoColor=61DAFB" alt="React and Vite">
  <img src="https://img.shields.io/badge/Wokwi-simulated%20hardware-2E7D32" alt="Wokwi simulation">
</p>

<p align="center">A showcase build for a university <b>CSE carnival</b>; the hardware runs in a Wokwi simulation.</p>

| | |
|---|---|
| **Project plan** | [docs/powertrack-overview.md](docs/powertrack-overview.md) |
| **Simulator** | [wokwi-powertrack/](wokwi-powertrack) (Wokwi ESP32 sketch) |
| **Repository** | <https://github.com/Turjo101365/powerTrack> |

<p align="center">
  <img src="docs/screens/pages/dashboard.webp" width="1200" alt="PowerTrack dashboard">
</p>

## Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Request lifecycle](#request-lifecycle)
- [Analytics](#analytics)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Reliability](#reliability)
- [Limitations](#limitations)
- [Security and privacy](#security-and-privacy)
- [Credits](#credits)
- [Team](#team)

## Overview

Households only see their electricity use when the bill arrives, with no warning about waste or a failing appliance. PowerTrack reads voltage, current and power from a PZEM-004T sensor on an ESP32, stores every reading, and turns it into a live dashboard with predictions, bill estimates, anomaly alerts and fault-risk warnings.

Two rules hold everywhere: **readings are validated before they are stored** (finite, non-negative numbers only), and **analytics are simple statistics you can check** — the trained model only takes over once enough history exists.

### Key features

- **Live readings:** voltage, current and power every few seconds from each device.
- **Several devices:** every device with its load, last reading, online state and its own relay; charts for one device or all together.
- **Monthly bill report:** measured energy per day and per device, with cost, share and a CSV download.
- **Usage history:** readings by range and latest values.
- **Predictions:** next-day kWh and peak hours from recent readings.
- **Anomaly detection:** a reading more than 3 standard deviations from the recent mean is flagged; each device is compared with its own readings.
- **Alerts:** a load limit per device; a reading above it raises an alert that stays open until you close it.
- **Fault risk:** over-current and voltage-sag warnings.
- **Savings:** monthly bill estimate, recommendations, carbon footprint and a solar simulation.
- **Owner sign-in:** relays, limits and alerts can only be changed after signing in, or with the relay key.

### Endpoints

| Method and path | Purpose |
|---|---|
| `POST /api/readings` | Store a reading (`device_id`, `voltage`, `current`, `power_watts`) |
| `GET /api/readings`, `/latest`, `/range` | Readings, latest value, a time range; `?device_id=` limits them to one device |
| `GET /api/readings/health` | Whether the API and its storage work |
| `GET /api/reports/monthly?month=&tariff=` | Energy and cost per day and device; `&format=csv` as a file |
| `GET /api/predictions/next-day`, `/peak-hours` | Next-day kWh and peak hours |
| `POST /api/detect/anomaly`, `GET /api/analytics/zscores` | Anomaly check and z-scores |
| `GET /api/detect/fault-risk` | Over-current / voltage-sag risk |
| `GET /api/bill-estimate?tariff=` | Monthly kWh and cost (default tariff 0.12 per kWh) |
| `GET /api/recommendations`, `GET /api/carbon-footprint` | Saving tips and CO₂ estimate |
| `POST /api/simulate/solar` | Solar and battery savings simulation |
| `GET/POST /api/devices` | Devices with their last reading and relay state; register one |
| `GET/POST /api/devices/relay` | Relay of a device (POST needs a sign-in or the relay key) |
| `PUT /api/devices/:device_id/limit` | Alert limit in watts (needs a sign-in or the relay key) |
| `GET /api/alerts`, `POST /api/alerts/:id/resolve` | Alerts, and closing one (needs a sign-in or the relay key) |
| `POST /api/auth/login`, `/logout`, `GET /api/auth/me` | Owner sign-in |
| `POST /predict`, `POST /train` (ML service, port 8000) | Prediction and training |

## Screenshots

Captured from a local run with 40 days of simulated readings from three devices (no real meter attached).

<table>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/dashboard.webp" alt="Dashboard"><br><sub><b>Dashboard</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/live.webp" alt="One device, live"><br><sub><b>One device, live</b></sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/devices.webp" alt="Devices and relays"><br><sub><b>Devices and relays</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/alerts.webp" alt="Alerts"><br><sub><b>Alerts</b></sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/monthly.webp" alt="Monthly bill report"><br><sub><b>Monthly bill report</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/usage.webp" alt="Usage history"><br><sub><b>Usage history</b></sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/ai.webp" alt="AI analytics"><br><sub><b>AI analytics</b></sub></td></tr>
</table>

## Architecture

```mermaid
flowchart LR
    S["PZEM-004T sensor"] --> E["ESP32<br/>Wi-Fi HTTP every 5 s"]
    E -- "POST /api/readings" --> A["Node.js API"]
    A --> DB[("PostgreSQL<br/>Supabase REST fallback")]
    A --> M["Python ML service<br/>FastAPI"]
    A --> D["React dashboard"]
    E -. "poll every 3 s" .-> R["Relay command"]
```

| File | Responsibility |
|---|---|
| `backend/index.js` | Starts the Express API |
| `backend/routes/` | Endpoints: readings, insights, tools, devices, reports, alerts, auth |
| `backend/lib/` | Storage, forecast and anomaly maths, monthly report, relays, limits, sessions |
| `backend/db_schema.sql`, `apply_schema.js` | Tables `readings`, `predictions`, `alerts`, `devices`, `relay_states`, `device_limits` |
| `backend/simulate.js` | Generates readings when no meter is attached |
| `backend/tunnel.js` | ngrok tunnel so the online simulator can reach a local API |
| `backend/ml_service/app.py`, `train.py` | FastAPI predict / train; RandomForest training script |
| `frontend/src/` | React dashboard: `pages/`, `components/`, `charts/`, `lib/` |
| `wokwi-powertrack/` | ESP32 sketch and Wokwi diagram |
| `docs/` | Overview and phased plan |

## Request lifecycle

One reading, from the meter to the dashboard:

```mermaid
sequenceDiagram
    participant E as ESP32
    participant A as API
    participant D as Database
    participant W as Dashboard
    E->>A: POST /api/readings (voltage, current, power)
    A->>A: validate: required fields, finite non-negative numbers
    A->>D: insert (PostgreSQL, or Supabase REST if TCP is unreachable)
    A->>A: above the limit of the device? raise an alert
    W->>A: poll latest, predictions, anomaly, fault risk
    A->>D: recent readings
    A-->>W: values, z-score, bill estimate
    E->>A: GET /api/devices/relay?device_id=…
    A-->>E: relay on / off
```

## Analytics

| Output | How it is computed |
|---|---|
| Next-day kWh | Mean power of each device in the last 500 readings, added up, × 24 h ÷ 1000 |
| Peak hours | Hour of day with the highest load of all devices together over the last 2,000 readings |
| Anomaly | z = (value − mean) ÷ standard deviation over the last 200 readings of the same device; anomaly if z > 3 |
| Fault risk | High for over-current, medium for a voltage sag, otherwise low |
| Bill estimate | Daily kWh × 30 × tariff |
| Monthly report | Average of two readings × the time between them, per device; gaps over 2 hours count as off |
| Carbon | Daily kWh × 0.82 kg CO₂ per kWh |
| ML service | `heuristic-v1` (mean power × 24) until `train.py` has enough hourly history for a RandomForest |

## Quick start

```bash
cd backend && npm install
cp .env.example .env              # DATABASE_URL (or SUPABASE_URL + SUPABASE_SERVICE_ROLE)
node apply_schema.js && node index.js        # API on http://localhost:3000
node simulate.js                             # optional: fake readings

cd backend/ml_service && pip install -r requirements.txt && python -m uvicorn app:app --port 8000
cd frontend && npm install && npm run dev

# checks (CI runs the same)
cd backend && npm test              # 39 API tests; set TEST_DATABASE_URL to run them on an empty PostgreSQL database
cd frontend && npm test && npm run build
```

For the Wokwi sketch, point `API_BASE_URL` at your API (through the Wokwi gateway or an ngrok tunnel); see [wokwi-powertrack/README.md](wokwi-powertrack/README.md).

## Configuration

Settings come from `backend/.env`; see `backend/.env.example`.

| Var | Default | Meaning |
|---|---|---|
| `DATABASE_URL` | local PostgreSQL | Readings database |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE` | none | REST fallback when PostgreSQL TCP is unreachable |
| `RELAY_API_KEY` | none | Required for relay commands in production (`X-Relay-Api-Key` or Bearer) |
| `ADMIN_PASSWORD` | none | Password of the owner sign-in; without it the sign-in is off |
| `HOME_TIME_ZONE` | `Asia/Dhaka` | Time zone for days and peak hours |
| `PORT` | `3000` | API port |
| `NGROK_AUTHTOKEN` | none | Tunnel for the online simulator |

## Reliability

| Layer | What it does |
|---|---|
| Validation | Missing fields return 400; non-finite or negative values return 422 |
| Storage | PostgreSQL first, Supabase REST as a fallback |
| Relay | Disabled in production unless a password or relay key is set; the state survives a restart |
| Hardware | The full loop can run with `simulate.js` or the Wokwi sketch, no real meter needed |

## Limitations

- The ML service uses a heuristic until enough hourly history exists; the training script is not wired into the API yet.
- Relay control is optional and off by default.
- There is no hosted deployment yet.
- Screenshots use simulated readings, not a real meter.

## Security and privacy

- Changes need a sign-in or the relay key in production; never commit `.env`.
- The session is a signed cookie that scripts cannot read; ten wrong passwords block an address for 15 minutes.
- Sending readings and registering a device need no key, so that a sensor can start on its own; keep the API in a trusted network or behind a tunnel you control.
- Use the Supabase service-role key only on the server.
- Readings stay in your own database.

## Credits

- Hardware simulation on Wokwi; sensor: PZEM-004T on ESP32.
- Open-source packages: Express, pg, React, Vite, FastAPI, scikit-learn.
- License: none yet; all rights reserved by the author until one is added.

## Team

| Name | Role | GitHub |
|---|---|---|
| Tanmoy Chowdhury Turjo | Contributor | [@Turjo101365](https://github.com/Turjo101365) |

---

<p align="center"><sub>Part of <a href="https://github.com/Turjo101365">Tanmoy Chowdhury Turjo</a>’s portfolio · <a href="https://turjo-portfolio.onrender.com">turjo-portfolio.onrender.com</a></sub></p>
