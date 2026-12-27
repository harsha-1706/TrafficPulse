# TrafficPulse — Database Engineering Branch (`harsha-database`)

**TrafficPulse** is an independent **Mobility Tech** traffic analytics, simulation, statistical forecasting, and AI-assisted prediction platform built by Team **TRINETRA-X** (`YUGMORA '26`), inspired by the Bengaluru Mobility Challenge 2024.

- **Official Repository:** https://github.com/harsha-1706/TrafficPulse
- **Branch Scope (`harsha-database`):** Preserves the Phase 1–3 foundational PostgreSQL schema blueprint (`DATABASE_DESIGN.md`), initial 7-table schema migration (`20261217000100`), and reference seed data (`seed.sql`) originally integrated into `develop` via PR #1.
- **Production Runtime Note (`main` / `develop`):** Production TrafficPulse has completed its migration from Supabase PostgreSQL to **Neon PostgreSQL** (`neondb`, Node `pg` driver). Subsequent PL/pgSQL functions (`20261217000200`–`400`), Express REST API (`23` endpoints), Next.js `16.5.2` frontend, ML/AI predictor (`ml/`), and Neon runtime integration reside on `develop` and `main`.

---

## Live Production Deployment (Served from `main`)

- **Frontend (Vercel Hobby · `trafficpulse-web`):** https://trafficpulse-web.vercel.app
- **Backend REST API (Vercel Hobby · `trafficpulse-api`):** https://trafficpulse-api.vercel.app
- **Neon Database Health:** https://trafficpulse-api.vercel.app/api/v1/health/database

---

## Database Artifacts Present on This Branch

| Artifact | Purpose |
| --- | --- |
| [DATABASE_DESIGN.md](DATABASE_DESIGN.md) | Entity-relationship blueprint, normalization rules, constraints, and index design |
| [20261217000100_initial_trafficpulse_schema.sql](supabase/migrations/20261217000100_initial_trafficpulse_schema.sql) | Creates all 7 relational tables, constraints, indexes, and RLS baseline |
| [seed.sql](supabase/seed.sql) | Idempotently seeds the 7 canonical vehicle categories and PCU weights |
| [supabase/README.md](supabase/README.md) | Migration overview and legacy Supabase CLI notes |
| [supabase/config.jsonc](supabase/config.jsonc) | Legacy Supabase CLI project config (`bcvseouobwiuuocqgkng`, paused/inactive) |

### Seven Relational Tables Defined
1. `junctions` — Monitored intersections, coordinates, lane counts, and hourly PCU capacities
2. `vehicle_categories` — 7 vehicle classes (`car`, `two_wheeler`, `three_wheeler`, `bus`, `lcv`, `truck`, `bicycle`) and PCU conversion weights
3. `simulation_scenarios` — Synthetic traffic scenario definitions (`uq_simulation_scenarios_single_default`)
4. `traffic_observations` — Timestamped 15-minute observation intervals (`TIMESTAMPTZ`, `is_simulated`, `data_source`)
5. `observation_vehicle_counts` — Per-category vehicle & PCU breakdown per observation
6. `turning_movements` — `left`, `straight`, `right` movement counts per observation
7. `traffic_forecasts` — Predicted aggregate and category-level volumes (`is_predicted`, `is_simulated_basis`)

---

## Security & Data Provenance

- **Data Transparency:** Designed for structured synthetic traffic observations (`is_simulated = true`) and baseline/ML predictions (`is_predicted = true`)—never live CCTV detection or verified Bengaluru traffic authority feeds.
- **Migration Lineage:** `20261217000100` enabled PostgreSQL Row Level Security (`ENABLE ROW LEVEL SECURITY`) with legacy Supabase `default-deny` policies for `anon`/`authenticated`. In the current **Neon PostgreSQL** production runtime on `main`, Express connects strictly server-side using pooled `DATABASE_URL` (`neondb_owner`).
- **Additional Migrations:** Atomic simulation, analytics aggregation, and forecast batch PL/pgSQL functions (`20261217000200`–`20261217000400`) live on `harsha-backend`, `develop`, and `main`.

---

## Repository Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) | [DATABASE_DESIGN.md](DATABASE_DESIGN.md) | [CONTRIBUTING.md](CONTRIBUTING.md) | [BRANCHING_STRATEGY.md](BRANCHING_STRATEGY.md) | [HACKATHON_WORKFLOW.md](HACKATHON_WORKFLOW.md) | [TESTING.md](TESTING.md)
