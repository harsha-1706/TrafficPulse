# TrafficPulse Database Migrations & Legacy Supabase Config (`supabase/`)

Authoritative PostgreSQL schema migrations, PL/pgSQL functions, and seed SQL (`supabase/`), alongside legacy Supabase CLI configuration (`config.jsonc` project ref `bcvseouobwiuuocqgkng`). See the [branch README](../README.md) and [DATABASE_DESIGN.md](../DATABASE_DESIGN.md) for overall architecture.

> **Runtime Migration Notice:** Production TrafficPulse (`main` and `develop`) now runs on **Neon PostgreSQL** (`neondb`, server-side `pg` pool via `DATABASE_URL` and direct schema access via `DIRECT_URL`). The original Supabase project (`bcvseouobwiuuocqgkng`) is paused/inactive and is no longer used in production runtime.

## SQL Migrations & Seed Inventory (4 Migrations, 8 Functions)

1. [migrations/20261217000100_initial_trafficpulse_schema.sql](migrations/20261217000100_initial_trafficpulse_schema.sql) — Creates the 7 relational tables (`junctions`, `vehicle_categories`, `simulation_scenarios`, `traffic_observations`, `observation_vehicle_counts`, `turning_movements`, `traffic_forecasts`), indexes, constraints, and RLS statements.
2. [migrations/20261217000200_simulation_atomic_rpc.sql](migrations/20261217000200_simulation_atomic_rpc.sql) — Defines `public.insert_simulated_observations_batch` for transactional simulation batch writes.
3. [migrations/20261217000300_analytics_aggregation_rpcs.sql](migrations/20261217000300_analytics_aggregation_rpcs.sql) — Defines the 6 read-only analytics functions (`get_analytics_overview`, `get_analytics_junction_detail`, `get_analytics_traffic_trends`, `get_analytics_vehicle_distribution`, `get_analytics_congestion`, `get_analytics_turning_movements`).
4. [migrations/20261217000400_forecast_atomic_rpc.sql](migrations/20261217000400_forecast_atomic_rpc.sql) — Defines `public.insert_forecasts_batch` for atomic aggregate + category forecast persistence.
5. [seed.sql](seed.sql) — Idempotently seeds the 7 canonical vehicle categories (`car`, `two_wheeler`, `three_wheeler`, `bus`, `lcv`, `truck`, `bicycle`) and PCU weights.
