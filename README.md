# TrafficPulse — Frontend Dashboard Branch (`nihal-frontend`)

**TrafficPulse** is an independent **Mobility Tech** traffic analytics, synthetic simulation, statistical forecasting, and AI-assisted prediction platform created by Team **TRINETRA-X** (`YUGMORA '26`), inspired by the Bengaluru Mobility Challenge 2024.

- **Official Repository:** https://github.com/harsha-1706/TrafficPulse
- **Branch Scope (`nihal-frontend`):** Preserves the frontend UI/UX milestones through **FE-08.2** (PR #5: Mobility Control Tower redesign, Leaflet/OpenStreetMap geographic explorer, and full 7-route integration against the Phase 4.7 18-endpoint Express REST API baseline).
- **Production Runtime Note (`main` / `develop`):** Production TrafficPulse has completed Vercel Serverless integration (`trafficpulse-web` & `trafficpulse-api`), added the AI/ML Traffic Predictor (`ml/` + `AiTrafficPredictorPanel.tsx` + `23` endpoints), and **migrated its runtime database from Supabase PostgreSQL to Neon PostgreSQL** (`neondb`, Node `pg` driver).

---

## Live Production Deployment (Served from `main`)

- **Frontend (Vercel Hobby · `trafficpulse-web`):** https://trafficpulse-web.vercel.app
- **Backend REST API (Vercel Hobby · `trafficpulse-api`):** https://trafficpulse-api.vercel.app
- **Neon Database Health:** https://trafficpulse-api.vercel.app/api/v1/health/database

---

## Frontend Routes Implemented on This Branch (`apps/web/`)

1. `/` — Mobility Control Tower Landing Page with live REST API status preview (`"Live Backend Connected"` or graceful static fallback)
2. `/dashboard` — Control Tower Overview (`OperationalStatusStrip`, KPI cards with sparkline, Leaflet corridor map + keyboard junction pills, prioritized `Congestion Watchlist`, 7-class horizontal vehicle bar chart)
3. `/junctions` — Interactive Geographic Explorer, searchable junction ranking table, capacity comparison, and scoped detail inspector
4. `/analytics` — IST-aligned Historical Traffic Analytics (custom date range filters, dataset presets, 7-category filters, peak-hour analysis, congestion heatmap, equivalent-period comparison, paginated table)
5. `/turning-patterns` — Directional movement distribution (`left`, `straight`, `right`) and SVG intersection schematic
6. `/forecasting` — Statistical short-term forecast engine (`weighted_diurnal_trend_v1`, `15–120m` horizons, confidence interval bands, MAE/RMSE/MAPE evaluation). *(The experimental ML `AiTrafficPredictorPanel` resides on `vishwa-ml-llm-automation`, `develop`, and `main`.)*
7. `/simulation` — Synthetic traffic scenario generator (`409 Conflict` duplicate guard) and read-only timeline playback (`1x` / `2x` / `4x` speed)

---

## Technology Stack on This Branch vs. Production

| Layer | `nihal-frontend` Branch Snapshot | Current Production (`main` / `develop`) |
| --- | --- | --- |
| **Frontend** | Next.js `16.5.2` (App Router, Turbopack), React `19.3.1`, TypeScript `5`, Tailwind CSS `4`, Leaflet `1.9.4`, Recharts `3.11.3`, Framer Motion `15` | Same stack + `AiTrafficPredictorPanel.tsx` on `/forecasting` |
| **Backend API** | Express `4.21.2` (`18` Phase 4.7 REST endpoints) | Express `4.21.2` (`23` REST endpoints + Vercel `backend/api/index.js`) |
| **Database** | Legacy `@supabase/supabase-js` `2.120.1` (`backend/src/config/supabase.js`) | **Neon PostgreSQL** (`neondb`, Node `pg` `8.23.1`, pooled `DATABASE_URL`) |
| **ML / AI** | Not included on this branch | Offline Python trainer (`ml/`) + Ridge Regression JSON inference + grounded explainer |

- **Security & Provenance:** Frontend accesses data exclusively via the Express REST API (`NEXT_PUBLIC_API_BASE_URL`); zero server-side credentials appear in browser code. All traffic observations and forecasts are clearly labeled as synthetic or predicted demo data.

---

## Local Verification on This Branch

```powershell
# Express REST API (this branch expects legacy SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY in backend/.env)
npm --prefix backend install
npm --prefix backend test

# Next.js Frontend (apps/web/.env.local -> NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1)
corepack pnpm --dir apps/web install
corepack pnpm --dir apps/web run typecheck
corepack pnpm --dir apps/web run lint
corepack pnpm --dir apps/web run build
```

*(Note: For full Neon PostgreSQL local execution, switch to `main` or `develop`.)*

---

## Documentation Links

- [apps/web/README.md](apps/web/README.md) — Frontend module documentation
- [backend/README.md](backend/README.md) — Branch-snapshot backend REST API documentation
- [supabase/README.md](supabase/README.md) — SQL migrations & legacy Supabase config notice
- [docs/frontend-progress.md](docs/frontend-progress.md) — Frontend UI/UX milestones (`FE-04R` through `FE-08.2`)
- [backend/docs/FRONTEND_INTEGRATION_GUIDE.md](backend/docs/FRONTEND_INTEGRATION_GUIDE.md) — REST API integration guide
- [DATABASE_DESIGN.md](DATABASE_DESIGN.md) | [ARCHITECTURE.md](ARCHITECTURE.md) | [CONTRIBUTING.md](CONTRIBUTING.md)
