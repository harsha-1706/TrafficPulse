# TrafficPulse AI Traffic Predictor (`ml/`)

Offline Python ML training, feature engineering, chronological walk-forward evaluation, and JSON model artifact export for **TrafficPulse**. See the [root README](../README.md) and [backend README](../backend/README.md) for how the exported model runs inside the Express REST API.

> **Synthetic Data Disclaimer:** All training and evaluation observations are generated via a deterministic Python replica (`ml/data_loader.py`) of TrafficPulse's seeded synthetic simulator (`is_simulated = True`, `data_source = "simulated"`), spanning 24 hours (`96` x 15-minute intervals across 10 junctions = `960` observations, `376,099` vehicles, `387,167.65` PCU). This prototype does not model multi-day, weekday/weekend, weather, or live Bengaluru traffic patterns.

---

## Architecture (Zero-Budget Serverless Compatible)

- **Zero External Python Dependencies (`ml/pure_ml.py`):** Uses Python `3.10+` standard library only (avoiding native `.pyd`/`.dll` issues) to train and evaluate Ridge Regression, Random Forest Regressor, Extra Trees Regressor, and Gradient Boosting Regressor.
- **Chronological Evaluation (`ml/train_and_evaluate.py`, `ml/features.py`):** Evaluates a 5-fold expanding-window walk-forward CV (`3` valid regime folds evaluated; `2` regime folds excluded due to unseen morning-peak / night-onset regimes in early training windows) using a residual delta target (`total_vehicles - wavg_8_vehicles`). The exported artifact trains on steps `2..75` (`740` rows) with steps `76..95` (`200` rows) held out.
- **Serialized JSON Export (`backend/src/ai/artifacts/traffic_ml_model_v1.json`):** Exports the selected Ridge Regression model (`32` features, `modelVersion: v2`) and evaluation report (`ml/evaluation_report.json`) so Express executes deterministic in-process inference on Vercel Hobby without a separate Python runtime.
- **API & UI Integration:** Exposed via `/api/v1/ai/*` in `backend/` (backed at runtime by Neon PostgreSQL) and consumed by `AiTrafficPredictorPanel.tsx` on `/forecasting` in `apps/web/`.

---

## Commands & Verification

```powershell
# Train, evaluate chronologically, and regenerate JSON artifact + evaluation report
python ml\train_and_evaluate.py

# Run Python ML unit and parity tests (3/3 passing)
python -m unittest discover -s ml -p "test_*.py" -v
```
