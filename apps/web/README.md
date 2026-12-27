# TrafficPulse Web Frontend (`apps/web/`)

Next.js `16.5.2` (App Router + Turbopack) + TypeScript mobility analytics dashboard for **TrafficPulse** (Team **TRINETRA-X** · `YUGMORA '26`) on **`vishwa-ml-llm-automation`**. See the [branch README](../../README.md) and https://github.com/harsha-1706/TrafficPulse (production UI at https://trafficpulse-web.vercel.app) for full Neon-backed production details.

> **Security & Provenance Rules:** Never store database URLs, legacy Supabase keys, or LLM keys (`GEMINI_API_KEY`, `GROQ_API_KEY`) inside `apps/web/` or `NEXT_PUBLIC_*`. All data and AI inference requests flow exclusively through the Express REST API (`NEXT_PUBLIC_API_BASE_URL`), and all views distinguish synthetic observations (`Simulated`) from model outputs (`Predicted (Simulated Basis)`).

---

## Implemented Routes (`7` App Router Pages)

1. `/` — Mobility Control Tower Landing Page & live REST preview (`LandingPageView.tsx`)
2. `/dashboard` — Control Tower Overview, Leaflet corridor map & Watchlist (`OverviewDashboard.tsx`)
3. `/junctions` — Interactive junction explorer, ranking table & node inspector (`JunctionMonitoringView.tsx`)
4. `/analytics` — IST historical time-series, peak hours, heatmap & period comparison (`TrafficAnalyticsView.tsx`)
5. `/turning-patterns` — Approach SVG turning schematics & movement shares (`TurningPatternsView.tsx`)
6. `/forecasting` — Statistical short-term forecast engine (`ForecastingView.tsx`) **plus** Experimental AI Traffic Predictor & Grounded Explanation (`AiTrafficPredictorPanel.tsx`)
7. `/simulation` — Simulation generator (`409` duplicate guard) & read-only `1x`/`2x`/`4x` timeline playback (`SimulationView.tsx`)

---

## Key Frontend Modules (`src/` & `tests/`)

- `src/lib/api-client.ts` — Centralized `fetch` REST client reading `NEXT_PUBLIC_API_BASE_URL` (defaults to `http://localhost:5000/api/v1` locally)
- `src/lib/ai-predictor-helpers.ts` — Builds `POST /api/v1/ai/predict` payloads; omits `startTimestamp` by default (`Auto`) so the backend resolves each junction's latest completed observation
- `src/lib/use-api-resource.ts` — Abort-safe client loader with loading/refresh/error/retry handling
- `src/components/maps/CorridorLeafletMap.tsx` — Client-only Leaflet `1.9.4` + OpenStreetMap map with `relative z-0` stacking isolation and tile error fallback
- `tests/ai-predictor-helpers.test.mjs` — Unit tests for AI request timestamp validation and default origin handling (`5/5` passing)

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
