# TrafficPulse Web Frontend (`apps/web/`)

Next.js `16.5.2` (App Router + Turbopack) + TypeScript mobility analytics dashboard for **TrafficPulse** (Team **TRINETRA-X** · `YUGMORA '26`) on **`nihal-frontend`** (`FE-08.2` milestone). See the [branch README](../../README.md) and the official repository (`https://github.com/harsha-1706/TrafficPulse`, production site https://trafficpulse-web.vercel.app) for full Neon-backed production details.

> **Security & Provenance Rules:** Never embed server-side database credentials (`DATABASE_URL`, `DIRECT_URL`, or legacy `SUPABASE_SERVICE_ROLE_KEY`) or AI keys inside `apps/web/` or `NEXT_PUBLIC_*`. All traffic data flows through the Express REST API (`NEXT_PUBLIC_API_BASE_URL`) and distinguishes synthetic observations (`Simulated`) from forecasts (`Predicted (Simulated Basis)`).

---

## Implemented Routes on This Branch (`7` App Router Pages)

1. `/` — Mobility Control Tower Landing Page & live REST preview (`LandingPageView.tsx`)
2. `/dashboard` — Control Tower Overview, Leaflet corridor map & Watchlist (`OverviewDashboard.tsx`)
3. `/junctions` — Interactive junction explorer, ranking table & node inspector (`JunctionMonitoringView.tsx`)
4. `/analytics` — IST historical time-series, peak hours, heatmap & period comparison (`TrafficAnalyticsView.tsx`)
5. `/turning-patterns` — Approach SVG turning schematics & movement shares (`TurningPatternsView.tsx`)
6. `/forecasting` — Statistical short-term forecast engine (`ForecastingView.tsx`; experimental ML predictor added downstream in PR #7 on `main`/`develop`)
7. `/simulation` — Simulation generator & read-only `1x`/`2x`/`4x` timeline playback (`SimulationView.tsx`)

---

## Key Modules (`src/`)

- `src/lib/api-client.ts` — Centralized `fetch` REST client reading `NEXT_PUBLIC_API_BASE_URL` (defaults to `http://localhost:5000/api/v1` locally)
- `src/lib/use-api-resource.ts` — Abort-safe client resource loader with loading/refresh/error/retry handling
- `src/components/maps/CorridorLeafletMap.tsx` — Client-only Leaflet `1.9.4` + OpenStreetMap map with `relative z-0` stacking isolation and tile error fallback
- `src/components/motion/MotionPrimitives.tsx` — Reduced-motion-aware `ScrollReveal` primitives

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
```
