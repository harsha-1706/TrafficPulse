# TrafficPulse

**TrafficPulse** is a smart mobility traffic analytics, synthetic simulation, statistical forecasting, ML prediction, and grounded AI explanation platform built by **Team TRINETRA-X** for **YUGMORA '26** (inspired by the **Bengaluru Mobility Challenge 2024**).

> **Data Transparency Notice:** TrafficPulse operates on structured synthetic traffic observations (`isSimulated: true`, `dataSource: "simulated"`) and short-term statistical/ML predictions (`isPredicted: true`, `isSimulatedBasis: true`). It does not ingest live CCTV video streams or verified Bengaluru authority sensor feeds, and synthetic evaluation metrics must not be presented as validated real-world traffic accuracy.

---

## Project Status

- **Supabase-to-Neon Migration Complete:** The runtime database has been migrated from Supabase PostgreSQL to **Neon PostgreSQL** (`pg` driver) and promoted through `develop` into **`main`** (`trafficpulse-api` and `trafficpulse-web` auto-deploy from `main` on Vercel).
- **Verified Production Stack:** Express REST API (`23` endpoints), Neon PostgreSQL (`7` tables, `8` PL/pgSQL functions, `10` synthetic junctions, `960` 24-hour synthetic observations, `7` canonical vehicle categories), in-process ML prediction (`traffic_ml_model_v1`), and Next.js 16 dashboard (`7` App Router routes).
- **Verification Scope Note:** Automated backend (`75/75`), Python ML (`3/3`), frontend helper (`5/5`), TypeScript/ESLint/Next build checks, and live HTTP production checks (`/health/database`, `/analytics/overview`, frontend `/`) are verified after the Neon migration. Full interactive Chrome browser UI QA on the post-Neon `main` deployment has not been re-run separately in this documentation cycle.

---

## Live Production Deployment

| Service | Platform & Project | Root Directory | Branch | URL |
| --- | --- | --- | --- | --- |
| **Frontend Web App** | Vercel Hobby (`trafficpulse-web`) | `apps/web` | `main` | https://trafficpulse-web.vercel.app |
| **Backend REST API** | Vercel Hobby (`trafficpulse-api`) | `backend` | `main` | https://trafficpulse-api.vercel.app |
| **Database** | Neon PostgreSQL (`neondb` · `production`) | — | — | Server-side via `DATABASE_URL` |

- **API Base URL:** `https://trafficpulse-api.vercel.app/api/v1`
- **Backend Liveness:** https://trafficpulse-api.vercel.app/api/v1/health
- **Neon Database Health:** https://trafficpulse-api.vercel.app/api/v1/health/database
- **AI Evaluation Metrics:** https://trafficpulse-api.vercel.app/api/v1/ai/model/evaluation

---

## Key Features

- **Corridor Control Tower (`/dashboard`):** Operational status strip, corridor KPI summary with sparkline, interactive Leaflet + OpenStreetMap corridor map (`10` demo junctions with keyboard-accessible node pills), prioritized congestion watchlist, and 7-class vehicle breakdown.
- **Geographic Junction Explorer (`/junctions`):** Searchable junction ranking table, capacity comparison charts, and node-level inspection.
- **Historical Traffic Analytics (`/analytics`):** IST (`Asia/Kolkata`) aligned time-series aggregations (`15m`, `30m`, `60m`, `1440m` buckets with incomplete partial-bucket exclusion), 7-category filtering, peak-hour analysis, congestion heatmap, equivalent-period comparison, and paginated observations.
- **Turning Movement Analysis (`/turning-patterns`):** Approach-level `left`, `straight`, and `right` directional distribution and SVG intersection schematics.
- **Short-Term Forecasting & Experimental AI Predictor (`/forecasting`):** Statistical baseline (`weighted_diurnal_trend_v1`, `15–120m` horizons, MAE/RMSE/MAPE evaluation) alongside the in-process Ridge Regression AI Traffic Predictor (`traffic_ml_model_v1`) with per-junction automatic origin resolution, `Midpoint` backtesting, model isolation, and grounded explanations.
- **Synthetic Simulation Console (`/simulation`):** Deterministic scenario generator with PostgreSQL atomic batch persistence, `409 Conflict` duplicate-interval protection, and read-only `1x`/`2x`/`4x` timeline playback.
- **Mobility Landing Experience (`/`):** Product overview with live REST API status preview and graceful static fallback when offline.

---

## Architecture

```mermaid
flowchart LR
  User["Browser Client"] --> Web["Next.js 16 Frontend (apps/web · Vercel)"]
  Web -->|HTTPS JSON REST /api/v1| Api["Express 4.21 Serverless API (backend · Vercel)"]
  Api -->|Pooled TLS pg.Pool| Neon["Neon PostgreSQL (neondb · 7 tables · 8 functions)"]
  Ml["Offline Python ML Trainer (ml/)"] -->|Exports JSON artifact| Artifact["traffic_ml_model_v1.json (backend/src/ai/)"]
  Artifact --> Api
  Api -->|Optional server-side key or fallback| Explainer["Grounded AI Explainer (Gemini / Groq / Deterministic)"]
```

- **Strict Server-Side Data Boundary:** `apps/web` communicates exclusively with the Express REST API (`NEXT_PUBLIC_API_BASE_URL`). No database URLs, credentials, or LLM API keys ever ship to the browser.
- **Pooled vs. Direct Database Access:** Express connects via `pg.Pool` (`backend/src/config/db.js`) using Neon's pooled `DATABASE_URL` (automatically upgrading `sslmode=require` to `sslmode=verify-full` for `.neon.tech` hosts). Unpooled `DIRECT_URL` is reserved for direct SQL migrations and administrative verification.
- **In-Process Zero-Budget ML Inference:** The Python 3.10+ standard-library pipeline in `ml/` exports Ridge Regression weights to JSON (`backend/src/ai/artifacts/traffic_ml_model_v1.json`), which Express evaluates synchronously without a separate Python microservice.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js `16.5.2` (App Router, Turbopack), React `19.3.1`, TypeScript `5`, Tailwind CSS `4`, Leaflet `1.9.4`, Recharts `3.11.3`, Framer Motion `15`, Lucide React `1.93.0` |
| **Backend API** | Node.js `v20+` (verified `v24.21.0`), Express `4.21.2`, `pg` `8.23.1`, `helmet` `8.0.0`, `cors` `2.8.5`, `dotenv` `16.4.7` |
| **Database** | Neon PostgreSQL (`neondb` · `production`), 7 relational tables, 8 PL/pgSQL functions |
| **ML & AI** | Python `3.10+` stdlib offline trainer (`ml/pure_ml.py`), JSON Ridge Regression model (`backend/src/ai/ml-predictor.js`), grounded explanation service (`backend/src/ai/llm-explainer.js`) |
| **Testing & Tooling** | Node built-in test runner (`node --test`), Python `unittest`, ESLint `10`, TypeScript `tsc --noEmit`, OpenAPI `3.1.0`, Postman Collection |
| **Deployment & CI** | Vercel Hobby (`trafficpulse-web`, `trafficpulse-api`), Neon Free, GitHub Actions (`repo-governance.yml`) |

---

## Repository Structure

```text
Demo_project/ (TrafficPulse)
├── .github/workflows/       # Repository governance CI workflow
├── apps/web/                # Next.js 16 frontend application & helper tests
├── backend/                 # Express REST API, pg config, simulation, analytics, forecasting & AI
│   ├── api/index.js         # Vercel serverless entry point
│   ├── docs/                # OpenAPI 3.1 spec (openapi.json) & Frontend Integration Guide
│   ├── postman/             # Postman collection & local environment template
│   ├── src/                 # Modular routes, controllers, services, repositories, ai, simulation
│   └── tests/               # 19 offline Node test suites (75 tests)
├── docs/                    # Technical spec/handover & frontend milestone log
├── ml/                      # Offline Python ML trainer, feature engineering & evaluation tests
├── supabase/                # Legacy Supabase CLI config & authoritative SQL schema/RPC migrations
├── .env.example             # Root environment template
├── ARCHITECTURE.md          # System architecture & deployment topology
├── BRANCHING_STRATEGY.md    # Git workflow & branch protection rules
├── CONTRIBUTING.md          # Contributor conventions
├── DATABASE_DESIGN.md       # Entity-relationship blueprint & schema design
├── DEPLOYMENT.md            # Cloud deployment & local recovery runbook
├── HACKATHON_WORKFLOW.md    # Hackathon delivery workflow
├── TESTING.md               # Test suites & QA verification ledger
└── README.md                # Official project documentation
```

---

## Application Screens & Modules

| Route | Component | Purpose |
| --- | --- | --- |
| `/` | `LandingPageView.tsx` | Product landing page with live REST connectivity preview and offline fallback |
| `/dashboard` | `OverviewDashboard.tsx` | Corridor KPI strip, Leaflet corridor map, congestion watchlist, and vehicle distribution |
| `/junctions` | `JunctionMonitoringView.tsx` | Searchable junction explorer, ranking table, and node detail inspector |
| `/analytics` | `TrafficAnalyticsView.tsx` | IST historical trend charts, peak-hour bars, congestion heatmap, and period comparison |
| `/turning-patterns` | `TurningPatternsView.tsx` | Left / straight / right intersection schematics and directional breakdowns |
| `/forecasting` | `ForecastingView.tsx` & `AiTrafficPredictorPanel.tsx` | Statistical baseline forecasts (`15–120m`) + ML predictor + walk-forward evaluation |
| `/simulation` | `SimulationView.tsx` | Synthetic scenario generator (`409` duplicate guard) and read-only timeline playback |

---

## Database Architecture (Neon PostgreSQL)

TrafficPulse runs on **Neon PostgreSQL** (`neondb`), provisioned directly from the 4 authoritative SQL migration files and seed data in `supabase/`:

1. **`junctions`** — 10 synthetic Bengaluru-inspired intersections with coordinates, corridor metadata, lane count, geometry type, and hourly PCU capacity.
2. **`vehicle_categories`** — 7 seeded vehicle classes with Passenger Car Unit (PCU) weights: `car` (`1.00`), `two_wheeler` (`0.50`), `three_wheeler` (`0.80`), `bus` (`3.00`), `lcv` (`1.50`), `truck` (`3.00`), `bicycle` (`0.25`).
3. **`simulation_scenarios`** — Synthetic scenario metadata with a single-default partial unique constraint (`uq_simulation_scenarios_single_default`).
4. **`traffic_observations`** — 15-minute UTC (`TIMESTAMPTZ`) observations carrying `total_vehicles`, `total_pcu`, `avg_speed_kmh`, `congestion_index`, `congestion_level`, `is_simulated`, and `data_source`.
5. **`observation_vehicle_counts`** — Per-category counts and PCU totals referencing `traffic_observations` and `vehicle_categories`.
6. **`turning_movements`** — Directional `left`, `right`, and `straight` integer counts summing to observation totals.
7. **`traffic_forecasts`** — Predicted aggregate and category forecasts isolated from historical observations (`is_predicted = true`, `is_simulated_basis = true`, `model_name`).

- **PL/pgSQL Functions (`8` total):** `insert_simulated_observations_batch` (atomic simulation write), `get_analytics_overview`, `get_analytics_junction_detail`, `get_analytics_traffic_trends`, `get_analytics_vehicle_distribution`, `get_analytics_congestion`, `get_analytics_turning_movements` (read-only UTC/date_bin analytics), and `insert_forecasts_batch` (atomic forecast write).
- **Health Check:** `GET /api/v1/health/database` performs a read-only query against `public.vehicle_categories` and verifies all 7 expected category codes.
- **Legacy `supabase/` Note:** `supabase/` (`config.jsonc` ref `bcvseouobwiuuocqgkng`) is retained strictly as the historical schema/RPC source and paused legacy project record; `@supabase/supabase-js` has been removed from `backend/package.json`.

---

## Data & Simulation Workflow

- **Seeded Network & Scenario (`npm --prefix backend run init:demo`):** Idempotently upserts the 10 demo junctions (`TP-ORR-01` .. `TP-WST-01`) and ensures default scenario `tp-sim-weekday-typical-v1`.
- **Deterministic Synthetic Generation:** Uses a seeded FNV-1a + Mulberry32 generator evaluated on IST morning/evening peaks and night/midday off-peak curves, persisted as 15-minute UTC intervals via `POST /api/v1/simulation/generate`.
- **Duplicate Protection:** Re-generating an already populated `(scenario_id, junction_id, interval_start)` window fails cleanly with `409 Conflict` (`DUPLICATE_RECORD`) via PostgreSQL unique constraints.
- **Forecasting & ML Provenance:** Statistical forecasting (`weighted_diurnal_trend_v1`) and ML prediction (`traffic_ml_model_v1`) operate strictly on historical synthetic observations prior to each origin timestamp and tag every output as predicted on a simulated basis.

---

## Installation & Local Development

### Prerequisites
- Node.js `v20+` (verified `v24.21.0`)
- `pnpm` (`corepack enable` or npm global `pnpm`, `apps/web` uses `pnpm@12.29.0`)
- Python `3.10+` (only needed to run offline ML training/tests in `ml/`)
- A Neon PostgreSQL database provisioned with the SQL files in `supabase/migrations/` and `supabase/seed.sql`

### 1. Clone and Install Dependencies
```powershell
git clone https://github.com/harsha-1706/TrafficPulse.git
cd TrafficPulse

# Install Express backend dependencies
npm --prefix backend install

# Install Next.js frontend dependencies
corepack pnpm --dir apps/web install
```

### 2. Configure Environment Variables
Create gitignored local environment files from the templates:
- Copy `backend/.env.example` → `backend/.env` and add your Neon `DATABASE_URL` (pooled) and `DIRECT_URL` (unpooled).
- Copy `apps/web/.env.example` → `apps/web/.env.local` (`NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1`).

*(Never commit `.env`, `.env.local`, database URLs, or API keys.)*

### 3. Run Locally
```powershell
# Terminal 1 — Express REST API (http://localhost:5000)
npm --prefix backend run init:demo   # Optional first-time junction & scenario seed check
npm --prefix backend start           # Or: npm --prefix backend run dev

# Terminal 2 — Next.js Frontend (http://localhost:3100)
corepack pnpm --dir apps/web run dev -- -p 3100
```

### 4. Offline ML Training (Optional)
```powershell
python ml\train_and_evaluate.py
```

---

## Environment Variables

### Backend (`backend/.env` & Vercel `trafficpulse-api`)
| Variable | Required | Default / Example | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | `postgresql://<user>:<password>@<ep-pooler>.neon.tech/neondb?sslmode=require` | Pooled Neon runtime connection used by `pg.Pool` (`sslmode=verify-full` normalized for `.neon.tech`) |
| `DIRECT_URL` | No (migrations/admin) | `postgresql://<user>:<password>@<ep>.neon.tech/neondb?sslmode=require` | Unpooled Neon connection for SQL migrations and schema tasks |
| `NODE_ENV` | No | `development` (`production` on Vercel) | Environment mode (`development \| test \| production`) |
| `PORT` | No | `5000` | Local HTTP listen port (`src/server.js`) |
| `CORS_ORIGIN` | No | `http://localhost:3000,http://localhost:3100,http://localhost:5173` (`https://trafficpulse-web.vercel.app` in prod) | Comma-separated allowed browser origins |
| `AI_EXPLANATION_PROVIDER` | No | `auto` (`auto \| gemini \| groq \| none`) | Controls optional server-side LLM explanation provider |
| `GEMINI_API_KEY` | No | *(empty)* | Optional server-side Google Gemini API key; falls back to deterministic analytics if unset |
| `GROQ_API_KEY` | No | *(empty)* | Optional server-side Groq API key; falls back to deterministic analytics if unset |

### Frontend (`apps/web/.env.local` & Vercel `trafficpulse-web`)
| Variable | Required | Default / Example | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Local optional / Prod yes | `http://localhost:5000/api/v1` (prod: `https://trafficpulse-api.vercel.app/api/v1`) | Public base URL of the Express REST API |

---

## API Documentation

- **OpenAPI 3.1 Specification:** [backend/docs/openapi.json](backend/docs/openapi.json) (`23` routes documented)
- **Frontend Integration Guide:** [backend/docs/FRONTEND_INTEGRATION_GUIDE.md](backend/docs/FRONTEND_INTEGRATION_GUIDE.md)
- **Postman Collection:** [backend/postman/TrafficPulse_Mobility_Demo_API.postman_collection.json](backend/postman/TrafficPulse_Mobility_Demo_API.postman_collection.json) + [local environment template](backend/postman/TrafficPulse_Local.postman_environment.example.json)

| Group | Endpoints | Summary |
| --- | --- | --- |
| **Health** | `GET /api/v1/health`, `GET /api/v1/health/database` | HTTP liveness and live Neon `vehicle_categories` check |
| **Reference** | `GET /api/v1/vehicle-categories`, `GET /api/v1/junctions`, `GET /api/v1/junctions/:id` | Active junctions and PCU vehicle categories |
| **Simulation** | `GET /api/v1/simulation/scenarios`, `POST /api/v1/simulation/generate` | Scenario listing and atomic synthetic batch creation (`409` duplicate check) |
| **Analytics** | `GET /api/v1/analytics/overview`, `/junctions/:id`, `/traffic-trends`, `/vehicle-distribution`, `/congestion`, `/turning-movements` | PostgreSQL-aggregated metrics, UTC time buckets, vehicle splits, congestion, and turning shares |
| **Forecasts** | `POST /api/v1/forecasts/generate`, `GET /api/v1/forecasts`, `/compare`, `/junctions/:id`, `/:id` | Statistical baseline generation, querying, and MAE/RMSE/MAPE evaluation |
| **AI Predictor** | `POST /api/v1/ai/predict`, `GET /api/v1/ai/predictions`, `/predictions/:junctionId`, `/model/evaluation`, `POST /api/v1/ai/explain` | In-process ML forecasts, walk-forward CV metrics, and grounded narrative summaries |

---

## Testing and Quality Verification

Verified locally on the migrated codebase:

| Check | Command | Latest Verified Result |
| --- | --- | --- |
| **Backend Tests** | `npm --prefix backend test` | **75/75 passed** across **19 suites** (mocked/injected unit, route, contract & error tests) |
| **Frontend AI Helper Tests** | `node --test apps/web/tests/ai-predictor-helpers.test.mjs` | **5/5 passed** (`1` suite) |
| **Python ML Pipeline Tests** | `python -m unittest discover -s ml -p "test_*.py" -v` | **3/3 passed** |
| **Frontend Typecheck** | `corepack pnpm --dir apps/web run typecheck` | **Passed** (`0` errors) |
| **Frontend Lint** | `corepack pnpm --dir apps/web run lint` | **Passed** (`0` errors) |
| **Frontend Production Build** | `corepack pnpm --dir apps/web run build` | **Passed** (Next.js `16.5.2` Turbopack; all 7 app routes compiled) |
| **GitHub Governance CI** | `.github/workflows/repo-governance.yml` | **Passing** on `develop` & `main` |

---

## Production Deployment

Both production apps deploy automatically from **`main`** on **`harsha-1706/TrafficPulse`** via Vercel Git integration (₹0 Vercel Hobby + Neon Free tiers):
- **`trafficpulse-api`** (`backend` root): Uses [backend/api/index.js](backend/api/index.js) and [backend/vercel.json](backend/vercel.json) (`includeFiles: "src/ai/artifacts/**"`). Connected to Neon via `DATABASE_URL` in Vercel environment variables.
- **`trafficpulse-web`** (`apps/web` root): Next.js build pointing `NEXT_PUBLIC_API_BASE_URL` to `https://trafficpulse-api.vercel.app/api/v1`.

See [DEPLOYMENT.md](DEPLOYMENT.md) for deployment commands and hackathon local recovery steps. *(Note: some older text in [DEPLOYMENT.md](DEPLOYMENT.md) and [TESTING.md](TESTING.md) records the pre-migration Supabase snapshot.)*

---

## Troubleshooting

- **`503 DATABASE_NOT_CONFIGURED` on `/api/v1/health/database`:** `DATABASE_URL` is missing or empty in `backend/.env` or Vercel project environment variables.
- **CORS blocked in browser:** Add your frontend origin (e.g., `http://localhost:3100` or `https://trafficpulse-web.vercel.app`) to `CORS_ORIGIN` in `backend/.env`.
- **`409 Conflict` on `POST /api/v1/simulation/generate`:** Selected `(scenario_id, junction_id, interval_start)` intervals already exist in Neon; query existing intervals or pick a fresh window.
- **`400 STALE_HISTORICAL_DATA` on `POST /api/v1/ai/predict`:** Explicit `startTimestamp` is more than `30` minutes past the junction's latest completed observation; omit `startTimestamp` (or choose `Auto` in the UI) so the backend resolves the junction-specific latest timestamp.
- **Static fallback preview on landing page or API offline banner:** Verify the Express backend is running on port `5000` (or reachable on Vercel) and `NEXT_PUBLIC_API_BASE_URL` ends cleanly in `/api/v1`.

---

## Team & Branch Ownership

| Contributor | Role | Assigned Branch(es) |
| --- | --- | --- |
| **Harsha** (`@harsha-1706`) | Repository Owner, Database & Backend Engineering | `harsha-database`, `harsha-backend` |
| **Nihal** (`@kandikatlanihal0-dotcom`) | Frontend Dashboard & UI/UX | `nihal-frontend` |
| **Vishwa** (`@25211a05m8-wq`) | ML Training Pipeline & AI Explanation | `vishwa-ml-llm-automation` |

- [ARCHITECTURE.md](ARCHITECTURE.md) | [DATABASE_DESIGN.md](DATABASE_DESIGN.md) | [DEPLOYMENT.md](DEPLOYMENT.md) | [TESTING.md](TESTING.md) | [docs/TECHNICAL_SPEC_AND_HANDOVER.md](docs/TECHNICAL_SPEC_AND_HANDOVER.md) | [CONTRIBUTING.md](CONTRIBUTING.md) | [BRANCHING_STRATEGY.md](BRANCHING_STRATEGY.md) | [HACKATHON_WORKFLOW.md](HACKATHON_WORKFLOW.md)
