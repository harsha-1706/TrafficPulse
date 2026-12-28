# TrafficPulse Database Migrations & Legacy Supabase Config (`supabase/`)

Authoritative PostgreSQL schema migrations, PL/pgSQL functions, and seed SQL for **TrafficPulse**, alongside the **legacy** Supabase CLI configuration (`config.jsonc` project ref `bcvseouobwiuuocqgkng`). See the [root README](../README.md) and [DATABASE_DESIGN.md](../DATABASE_DESIGN.md) for overall architecture and entity design.

> **Runtime Migration Notice (Neon PostgreSQL Active):**
> TrafficPulse migrated its live runtime database from Supabase PostgreSQL to **Neon PostgreSQL** (`neondb` · `production` branch). The original Supabase project (`bcvseouobwiuuocqgkng`) is paused/inactive and is **no longer used at runtime** by `backend/` or `apps/web/`. These SQL files remain the canonical schema and PL/pgSQL function source used to provision Neon PostgreSQL.

---

## Authoritative SQL Migrations & Seed Inventory (4 Migrations, 8 Functions)

1. [20261217000100_initial_trafficpulse_schema.sql](migrations/20261217000100_initial_trafficpulse_schema.sql) — Creates the 7 relational tables (`junctions`, `vehicle_categories`, `simulation_scenarios`, `traffic_observations`, `observation_vehicle_counts`, `turning_movements`, `traffic_forecasts`), indexes, constraints, and `ENABLE ROW LEVEL SECURITY` statements.
2. [20261217000200_simulation_atomic_rpc.sql](migrations/20261217000200_simulation_atomic_rpc.sql) — Defines **`public.insert_simulated_observations_batch`** (`SECURITY INVOKER`, `SET search_path = public`) for transactional batch inserts of observations, category counts, and turning movements.
3. [20261217000300_analytics_aggregation_rpcs.sql](migrations/20261217000300_analytics_aggregation_rpcs.sql) — Defines **6 read-only analytics functions** (`STABLE`, `SECURITY INVOKER`): `get_analytics_overview`, `get_analytics_junction_detail`, `get_analytics_traffic_trends`, `get_analytics_vehicle_distribution`, `get_analytics_congestion`, and `get_analytics_turning_movements`.
4. [20261217000400_forecast_atomic_rpc.sql](migrations/20261217000400_forecast_atomic_rpc.sql) — Defines **`public.insert_forecasts_batch`** (`SECURITY INVOKER`) for atomic aggregate + category forecast persistence.
5. [seed.sql](seed.sql) — Idempotently seeds the 7 canonical vehicle categories (`car`, `two_wheeler`, `three_wheeler`, `bus`, `lcv`, `truck`, `bicycle`) and PCU weights.

---

## Provisioning vs. Legacy Supabase CLI

- **Current Neon PostgreSQL Workflow:** Provision new Neon environments by executing `20261217000100` through `20261217000400` plus `seed.sql` in dependency order over Neon's unpooled `DIRECT_URL` (followed by `npm --prefix backend run init:demo`). Note: `REVOKE ... FROM PUBLIC` / `GRANT EXECUTE ... TO service_role` statements reflect historical Supabase role guards; Neon connects as `neondb_owner` over pooled TLS `DATABASE_URL` inside `backend/src/config/db.js`.
- **Legacy Supabase CLI (`config.jsonc`):** Retained only for historical migration traceability. Do not place `SUPABASE_*` credentials in frontend code or `.env.example`.
