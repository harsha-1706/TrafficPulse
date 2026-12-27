# TrafficPulse Web Frontend (`apps/web/`)

Next.js `16.5.2` (App Router + Turbopack) + TypeScript mobility analytics dashboard for **TrafficPulse** (Team **TRINETRA-X** · YUGMORA '26), auto-deployed from `main` to Vercel Hobby at https://trafficpulse-web.vercel.app. See the [root README](../../README.md) for full architecture and backend setup.

> **Security & Provenance Rules:** Never place database URLs (`DATABASE_URL`, `DIRECT_URL`), LLM API keys (`GEMINI_API_KEY`, `GROQ_API_KEY`), or any legacy credentials inside `apps/web/` or `NEXT_PUBLIC_*` environment variables. All database reads/writes and AI inference flow strictly through the Express REST API (`https://trafficpulse-api.vercel.app/api/v1` in production), and all UI views preserve `Simulated` and `Predicted (Simulated Basis)` disclosures.

---

## Implemented Routes (7 App Router Pages)

1. `/` — Mobility Control Tower Landing Page with live REST connectivity preview (`LandingPageView.tsx`)
2. `/dashboard` — Control Tower Overview (`OperationalStatusStrip`, KPI cards + sparkline, Leaflet corridor map + keyboard pills, prioritized `Congestion Watchlist`, 7-class vehicle bars via `OverviewDashboard.tsx`)
3. `/junctions` — Interactive Geographic Explorer, searchable ranking table, and node detail inspector (`JunctionMonitoringView.tsx`)
4. `/analytics` — IST-aligned historical time-series, peak hours, congestion heatmap, equivalent-period comparison, and paginated table (`TrafficAnalyticsView.tsx`)
5. `/turning-patterns` — Approach `left` / `straight` / `right` SVG schematics and turning shares (`TurningPatternsView.tsx`)
6. `/forecasting` — Statistical short-term forecast engine (`ForecastingView.tsx`) **plus** Experimental AI Traffic Predictor & Grounded Explanation (`AiTrafficPredictorPanel.tsx`)
7. `/simulation` — Simulation generator (`409` duplicate guard) and read-only `1x`/`2x`/`4x` timeline playback (`SimulationView.tsx`)

---

## Key Frontend Modules (`src/` & `tests/`)

- `src/lib/api-client.ts` — Centralized `fetch` REST client reading `NEXT_PUBLIC_API_BASE_URL` (defaults to `http://localhost:5000/api/v1` locally; configured to `https://trafficpulse-api.vercel.app/api/v1` in Vercel Production)
- `src/lib/ai-predictor-helpers.ts` — Builds `POST /api/v1/ai/predict` requests; omits `startTimestamp` by default (`Auto`) so the backend resolves each junction's latest completed observation
- `src/lib/use-api-resource.ts` — Abort-safe client loader with loading, refresh, error, and manual retry states
- `src/components/maps/CorridorLeafletMap.tsx` — Client-only Leaflet `1.9.4` + OpenStreetMap corridor map with `relative z-0` stacking isolation and tile-failure fallback
- `src/components/motion/MotionPrimitives.tsx` — Reduced-motion-safe `IntersectionObserver` scroll animations
- `tests/ai-predictor-helpers.test.mjs` — Unit tests for AI request timestamp normalization and validation (`5/5` passing)

---

## Environment & Scripts

Copy [apps/web/.env.example](.env.example) to `apps/web/.env.local` for local development:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
```

```powershell
corepack pnpm --dir apps/web install
corepack pnpm --dir apps/web run dev -- -p 3100
corepack pnpm --dir apps/web run typecheck
corepack pnpm --dir apps/web run lint
corepack pnpm --dir apps/web run build
node --test apps/web/tests/ai-predictor-helpers.test.mjs
```
