# TrafficPulse — ML Forecasting & AI Explanation Branch (`vishwa-ml-llm-automation`)

**TrafficPulse** is an independent **Mobility Tech** traffic analytics, synthetic simulation, statistical forecasting, ML prediction, and AI-assisted explanation platform built by Team **TRINETRA-X** (`YUGMORA '26`), inspired by the Bengaluru Mobility Challenge 2024.

- **Official Repository:** https://github.com/harsha-1706/TrafficPulse
- **Branch Scope (`vishwa-ml-llm-automation`):** Contains the AI/ML prediction pipeline (`ml/`), in-process Node.js inference (`backend/src/ai/`), `/api/v1/ai/*` endpoints (`23` total OpenAPI endpoints), and `AiTrafficPredictorPanel.tsx` integrated onto `develop` via PR #7 (alongside the Vercel Serverless configuration and pre-Neon Supabase backend client).
- **Production Runtime Note (`main` / `develop`):** Production TrafficPulse has completed its Supabase-to-Neon database migration (`neondb`, Node `pg` driver) on `develop` and `main`, and Vercel (`trafficpulse-web` & `trafficpulse-api`) auto-deploys from `main`.

> **Synthetic Data Disclaimer:** All training, evaluation, and dashboard observations are structured synthetic demo traffic (`is_simulated = true`, `isSimulationData = true`) and short-term predictions (`isPredicted = true`). They do not represent live CCTV streams or verified real-world Bengaluru traffic measurements.

---

## Live Production Deployment (Served from `main`)

- **Frontend (Vercel Hobby · `trafficpulse-web`):** https://trafficpulse-web.vercel.app
- **Backend REST API (Vercel Hobby · `trafficpulse-api`):** https://trafficpulse-api.vercel.app
- **Neon Database Health:** https://trafficpulse-api.vercel.app/api/v1/health/database
- **AI Evaluation Metrics:** https://trafficpulse-api.vercel.app/api/v1/ai/model/evaluation

---

## AI & ML Capabilities on This Branch

- **Offline Training & Chronological CV (`ml/`):** Python `3.10+` standard-library trainer (`ml/train_and_evaluate.py`, `ml/pure_ml.py`, `ml/features.py`, `ml/data_loader.py`) evaluating Ridge Regression, Random Forest, Extra Trees, and Gradient Boosting across a 5-fold expanding-window walk-forward CV (`3` valid regime folds; `2` excluded cold-start regime folds) over synthetic 24-hour traffic (`960` intervals across `10` junctions) predicting residual delta (`total_vehicles - wavg_8_vehicles`).
- **Serialized JSON Artifact & In-Process Express Inference (`backend/src/ai/`):** Exports the selected Ridge Regression model ([traffic_ml_model_v1.json](backend/src/ai/artifacts/traffic_ml_model_v1.json), `32` features, `modelVersion: v2`) so Express executes deterministic inference synchronously (`ml-predictor.js`, `feature-engineering.js`), bundled cleanly via [backend/vercel.json](backend/vercel.json).
- **Per-Junction Origin & Freshness Guard:** Omitting `startTimestamp` resolves each junction's latest completed observation (`MAX_ORIGIN_GAP_MINUTES = 30`); stale explicit origins return `400 STALE_HISTORICAL_DATA`, while statistical `/api/v1/forecasts` routes isolate cleanly by `model_name`.
- **Grounded AI Explanations (`backend/src/ai/llm-explainer.js`):** Sends only computed ML `analyticsSummary` metrics (never invents traffic numbers); supports optional server-side `GEMINI_API_KEY` or `GROQ_API_KEY` and falls back cleanly to `deterministic_analytics` (`mode: "structured_analytics_fallback"`) when unconfigured or rate-limited.
- **Frontend Predictor Panel (`apps/web/src/components/forecasting/AiTrafficPredictorPanel.tsx`):** Integrated on `/forecasting` with junction selection, `15/30/60/120m` horizons, `Auto` / `Midpoint` origin controls, timeline + uncertainty band, 7-category predicted breakdown, and walk-forward evaluation metrics.

---

## AI REST Endpoints (`/api/v1/ai`)

- `POST /api/v1/ai/predict` — Runs single- or multi-junction ML inference (`persist: false` default) with grounded explanation
- `GET /api/v1/ai/predictions` — Lists stored ML forecast rows (`traffic_ml_model_v1`)
- `GET /api/v1/ai/predictions/:junctionId` — Fetches stored ML rows or runs on-demand inference
- `GET /api/v1/ai/model/evaluation` — Serves chronological evaluation benchmarks and limitations
- `POST /api/v1/ai/explain` — Generates grounded narrative highlights from structured analytics

---

## Setup & Verification on This Branch

```powershell
# Offline ML unit & pipeline parity tests (verified 3/3 OK)
python -m unittest discover -s ml -p "test_*.py" -v

# Frontend AI predictor helper tests (verified 5/5 passed)
node --test apps/web/tests/ai-predictor-helpers.test.mjs

# Backend on this branch uses pre-Neon @supabase/supabase-js (install branch deps before testing)
npm --prefix backend install
npm --prefix backend test
```

*(Note: For the production **Neon PostgreSQL** `pg` runtime and `75`-test suite, use `main` or `develop`.)*

---

## Documentation Links

- [ml/README.md](ml/README.md) — ML training pipeline and evaluation methodology
- [backend/README.md](backend/README.md) — Branch-snapshot backend REST API documentation (`23` endpoints)
- [apps/web/README.md](apps/web/README.md) — Frontend module documentation (`7` Next.js routes)
- [supabase/README.md](supabase/README.md) — SQL migrations & legacy Supabase config notice
- [DEPLOYMENT.md](DEPLOYMENT.md) | [DATABASE_DESIGN.md](DATABASE_DESIGN.md) | [ARCHITECTURE.md](ARCHITECTURE.md) | [CONTRIBUTING.md](CONTRIBUTING.md)
