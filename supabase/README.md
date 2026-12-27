# TrafficPulse Database Schema Snapshot (`supabase/`)

This directory holds the initial PostgreSQL schema migration, reference seed SQL, and legacy Supabase CLI configuration present on the **`harsha-database`** branch. See the [branch README](../README.md) and [DATABASE_DESIGN.md](../DATABASE_DESIGN.md) for full architecture and entity design.

> **Runtime Migration Notice:** Production TrafficPulse (`main` and `develop`) now runs on **Neon PostgreSQL** (`neondb`, server-side `pg` pool via `DATABASE_URL` and direct schema access via `DIRECT_URL`). The Supabase project referenced in `config.jsonc` (`bcvseouobwiuuocqgkng`) is legacy and paused/inactive, and `@supabase/supabase-js` is no longer part of the production runtime stack.

## Files Included on `harsha-database`

- [migrations/20261217000100_initial_trafficpulse_schema.sql](migrations/20261217000100_initial_trafficpulse_schema.sql) — Creates all 7 core relational tables (`junctions`, `vehicle_categories`, `simulation_scenarios`, `traffic_observations`, `observation_vehicle_counts`, `turning_movements`, `traffic_forecasts`), check/unique constraints, indexes, and RLS baseline statements.
- [seed.sql](seed.sql) — Idempotently seeds the 7 supported vehicle categories (`car`, `two_wheeler`, `three_wheeler`, `bus`, `lcv`, `truck`, `bicycle`) and PCU conversion weights.
- [config.jsonc](config.jsonc) — Legacy Supabase CLI project link configuration (`bcvseouobwiuuocqgkng`).

*(Note: Subsequent PL/pgSQL function migrations `20261217000200`–`20261217000400` were added in downstream integration and are present on `harsha-backend`, `develop`, and `main`.)*
