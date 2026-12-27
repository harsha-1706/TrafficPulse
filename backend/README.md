# TrafficPulse Backend (`backend/`)

Modular **Node.js + Express.js** REST API backend for **TrafficPulse** (an independent Mobility Tech traffic analytics demo inspired by the Bengaluru Mobility Challenge 2024). See the [root README](../README.md) for overall project architecture and branch workflow.

> **Production Runtime Status:**
> Connected to **Neon PostgreSQL** (`neondb`, `pg` `8.23.1` pooled runtime) and deployed automatically from `main` to Vercel Serverless (`trafficpulse-api`) via [api/index.js](api/index.js) and [vercel.json](vercel.json) at https://trafficpulse-api.vercel.app. Exposes **23 implemented REST endpoints** documented in [docs/openapi.json](docs/openapi.json) (`3.1.0`), [docs/FRONTEND_INTEGRATION_GUIDE.md](docs/FRONTEND_INTEGRATION_GUIDE.md), and [postman/TrafficPulse_Mobility_Demo_API.postman_collection.json](postman/TrafficPulse_Mobility_Demo_API.postman_collection.json).

---

## Architecture & Directory Structure

```text
backend/
  package.json
  package-lock.json
  .env.example
  .vercelignore
  vercel.json
  README.md
  api/
    index.js
  docs/
    FRONTEND_INTEGRATION_GUIDE.md
    openapi.json
  postman/
    TrafficPulse_Local.postman_environment.example.json
    TrafficPulse_Mobility_Demo_API.postman_collection.json
  src/
    app.js
    server.js
    ai/
      artifacts/
        traffic_ml_model_v1.json
      feature-engineering.js
      llm-explainer.js
      ml-predictor.js
    config/
      env.js
      db.js
    controllers/
      ai.controller.js
      analytics.controller.js
      forecast.controller.js
      health.controller.js
      junction.controller.js
      simulation.controller.js
      vehicle-category.controller.js
    repositories/
      ai.repository.js
      analytics.repository.js
      forecast.repository.js
      junction.repository.js
      simulation.repository.js
      vehicle-category.repository.js
    routes/
      ai.routes.js
      analytics.routes.js
      forecast.routes.js
      health.routes.js
      junction.routes.js
      simulation.routes.js
      vehicle-category.routes.js
    services/
      ai.service.js
      analytics.service.js
      database-health.service.js
      forecast.service.js
      junction.service.js
      simulation.service.js
      vehicle-category.service.js
    forecasting/
      forecast-engine.js
      forecast-patterns.js
    simulation/
      demo-network.js
      init-demo-network.js
      traffic-generator.js
      traffic-patterns.js
    middleware/
      error.middleware.js
      not-found.middleware.js
    utils/
      errors.js
  tests/
    ai-predictor.test.js
    analytics.test.js
    contracts.test.js
    db.test.js
    env.test.js
    forecasts.test.js
    health.test.js
    junctions.test.js
    simulation.test.js
    vehicle-categories.test.js
```

---

## Prerequisites, Environment & Startup

- **Node.js:** `v20+` recommended (verified with Node.js `v24.21.0`)
- **Database:** Neon PostgreSQL (`neondb`, `production` branch)

Copy [backend/.env.example](.env.example) to `backend/.env` locally (never commit `.env` or share secrets):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled Neon PostgreSQL URI used at runtime by `createDbPool` in `src/config/db.js` (normalizes `.neon.tech` `sslmode=require` to `sslmode=verify-full`) |
| `DIRECT_URL` | Unpooled Neon PostgreSQL URI reserved for migrations and direct schema inspection |
| `NODE_ENV` | `development` \| `test` \| `production` |
| `PORT` | HTTP listen port (`5000` default in `src/server.js`) |
| `CORS_ORIGIN` | Allowed frontend origins (`http://localhost:3000,http://localhost:3100,http://localhost:5173` locally) |
| `AI_EXPLANATION_PROVIDER` | Optional LLM mode: `auto` \| `gemini` \| `groq` \| `none` |
| `GEMINI_API_KEY` / `GROQ_API_KEY` | Optional server-side API keys (falls back cleanly to `deterministic_analytics` if unset) |

```powershell
npm --prefix backend install
npm --prefix backend start        # or: npm --prefix backend run dev
```

---

## Safe Demo Network & Scenario Initialization

To idempotently populate the **10 demo junctions** and **1 default simulation scenario** without touching existing observations or truncating tables:

```powershell
npm --prefix backend run init:demo
```

- Upserts junctions on unique `code` (`TP-ORR-01` .. `TP-WST-01`) across synthetic corridors (`flyover_interchange`, `signalized_4way`, `signalized_3way`, `roundabout`, 4–8 lanes, `2000–4500` PCU/hr capacity).
- Ensures default scenario `tp-sim-weekday-typical-v1` exists without violating `uq_simulation_scenarios_single_default`.
- **Disclaimer:** All junctions, coordinates, capacities, and generated counts are synthetic demo fixtures for testing and visualization only—never official Bengaluru traffic measurements.

---

## Simulation Model & Data Integrity

- **Deterministic Reproducibility:** Seeded FNV-1a + Mulberry32 PRNG keyed by `(seed, scenarioCode, junctionCode, intervalStart)` generates consistent synthetic volumes.
- **IST Diurnal Curve & UTC Storage:** Evaluates morning peak (`08:00–10:45 IST`), midday off-peak (`11:00–16:15 IST`), evening peak (`17:30–20:45 IST`), and night off-peak (`22:00–05:45 IST`), storing half-open `[interval_start, interval_end)` intervals in UTC `TIMESTAMPTZ` aligned to `interval_minutes = 15`.
- **Seven Vehicle Categories & DB PCU Weights:** Reads actual `pcu_factor` values from `public.vehicle_categories` and allocates exact integer counts summing to `total_vehicles`.
- **Congestion Calculation:** Uses `intervalCapacityPcu = hourly_capacity_pcu * (interval_minutes / 60)`, `congestion_index = total_pcu / intervalCapacityPcu`, and tiers (`<0.50` `low`, `<0.80` `moderate`, `<1.00` `high`, `>=1.00` `severe`).
- **Turning Movements:** Allocates `left`, `right`, and `straight` integer counts per junction geometry summing strictly to `total_vehicles`.
- **Atomic Persistence & Provenance:** Calls `public.insert_simulated_observations_batch` (originally authored in [20261217000200_simulation_atomic_rpc.sql](../supabase/migrations/20261217000200_simulation_atomic_rpc.sql) and provisioned in Neon PostgreSQL) via `pg.Pool` inside a single PostgreSQL transaction, enforcing `is_simulated = true`, `data_source = 'simulated'`, and non-null `scenario_id`. Duplicate intervals fail cleanly with `409 Conflict` (`DUPLICATE_RECORD`).

---

## Implemented Endpoints (23 Total)

### Health, Reference & Simulation (7 Endpoints)
- `GET /api/v1/health` — Express HTTP availability check (`database.checked: false`)
- `GET /api/v1/health/database` — Live read-only Neon check against `public.vehicle_categories` (verifies all 7 expected categories)
- `GET /api/v1/vehicle-categories` — Lists all 7 vehicle categories ordered by `display_order`
- `GET /api/v1/junctions` — Lists active junctions (`is_active = true`) ordered by `name`
- `GET /api/v1/junctions/:id` — Single active junction lookup (`400` invalid UUID, `404` missing)
- `GET /api/v1/simulation/scenarios` — Lists active simulation scenarios (`isSimulated: true`)
- `POST /api/v1/simulation/generate` — Generates and atomically persists simulated traffic observations (`max 96` intervals / `960` observations per request)

### Analytics & Historical Aggregation (`/api/v1/analytics` — 6 Endpoints)
All analytics endpoints invoke PostgreSQL functions in Neon (`20261217000300_analytics_aggregation_rpcs.sql`), enforce UTC ISO-8601 `[start, end)` bounds (max `31`-day span), exclude incomplete edge buckets via `date_bin`, and tag every response with `isSimulated: true` and `dataSource: "simulated"`.

| Endpoint | Query / Path Parameters | Purpose |
| --- | --- | --- |
| `GET /api/v1/analytics/overview` | `start`, `end`, `scenarioId` | Dataset totals, peak interval, most congested junction, category shares |
| `GET /api/v1/analytics/junctions/:id` | `:id` (UUID), `start`, `end`, `scenarioId` | Single-junction totals, speed, high/low intervals, categories, turning split |
| `GET /api/v1/analytics/traffic-trends` | `start`, `end`, `junctionId`, `scenarioId`, `intervalMinutes` (`15\|30\|60\|1440`), `limit` (`1..1000`) | UTC time-bucketed trends with category totals |
| `GET /api/v1/analytics/vehicle-distribution` | `start`, `end`, `junctionId`, `scenarioId` | Volume, percentage shares, and PCU contribution across all 7 categories |
| `GET /api/v1/analytics/congestion` | `start`, `end`, `junctionId`, `scenarioId`, `intervalMinutes` | Overall, per-junction, and time-series congestion levels |
| `GET /api/v1/analytics/turning-movements` | `start`, `end`, `junctionId`, `scenarioId` | Left/right/straight movement totals, shares, and per-junction breakdown |

### Short-Term Statistical Forecasting (`/api/v1/forecasts` — 5 Endpoints)
- **Method (`weighted_diurnal_trend_v1`):** Exponentially decayed 8-interval recent average + damped linear slope + IST time-of-day diurnal match; stored in `public.traffic_forecasts` via `public.insert_forecasts_batch` with `is_predicted: true`, `is_simulated_basis: true`.
- **Horizons:** `15`, `30`, `60`, `120` minutes (`15`-minute aligned intervals).

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/v1/forecasts/generate` | `POST` | Generates & atomically stores aggregate + 7 category forecasts (`201 Created`, `409` on duplicate) |
| `/api/v1/forecasts` | `GET` | Queries stored aggregate forecasts (`limit <= 500`, filters `weighted_diurnal_trend_v1`) |
| `/api/v1/forecasts/compare` | `GET` | Compares stored forecasts with matching observations (MAE, RMSE, zero-safe MAPE) |
| `/api/v1/forecasts/junctions/:id` | `GET` | Returns forecast records for a single active junction (`400`/`404` on bad/missing UUID) |
| `/api/v1/forecasts/:id` | `GET` | Retrieves a single forecast record by UUID |

### AI/ML Prediction & Grounded Explanation (`/api/v1/ai` — 5 Endpoints)
- **In-Process ML Artifact (`src/ai/artifacts/traffic_ml_model_v1.json`):** Trained offline in [../ml/README.md](../ml/README.md) (Ridge Regression over 32 lag, capacity, geometry, and IST diurnal features) and executed synchronously in Node.js; bundled for Vercel via `backend/vercel.json`.
- **Per-Junction Origin Resolution:** Omitting `startTimestamp` on `POST /api/v1/ai/predict` resolves each junction's latest completed `interval_end`; explicit origins >30 minutes past the latest observation fail cleanly with `400 STALE_HISTORICAL_DATA`.
- **Grounded Explanation (`src/ai/llm-explainer.js`):** Sends only computed `analyticsSummary` metrics (optional `GEMINI_API_KEY` / `GROQ_API_KEY`, server-side only; falls back automatically to `deterministic_analytics`).

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/v1/ai/predict` | `POST` | Runs single- or multi-junction ML predictions (`persist: false` default) with grounded explanation |
| `/api/v1/ai/predictions` | `GET` | Queries stored ML forecast rows (`model_name = traffic_ml_model_v1`) |
| `/api/v1/ai/predictions/:junctionId` | `GET` | Returns stored ML rows or runs on-demand inference (`live=false` disables fallback inference) |
| `/api/v1/ai/model/evaluation` | `GET` | Returns chronological walk-forward CV metrics, horizon comparisons, and prototype limitations |
| `/api/v1/ai/explain` | `POST` | Generates grounded narrative highlights for computed prediction analytics |

---

## API Contracts & Postman

- **OpenAPI 3.1.0 Specification:** [docs/openapi.json](docs/openapi.json)
- **Frontend Integration Guide:** [docs/FRONTEND_INTEGRATION_GUIDE.md](docs/FRONTEND_INTEGRATION_GUIDE.md)
- **Postman Collection:** [postman/TrafficPulse_Mobility_Demo_API.postman_collection.json](postman/TrafficPulse_Mobility_Demo_API.postman_collection.json) (8 folders, 19 requests covering Health, Reference, Simulation, Analytics, and Statistical Forecasts) + [Postman environment template](postman/TrafficPulse_Local.postman_environment.example.json).

---

## Automated Tests

Run the offline automated test suite (**75 tests across 19 suites** verified passing with injected mocks; no live DB credentials required):

```powershell
npm --prefix backend test
```
