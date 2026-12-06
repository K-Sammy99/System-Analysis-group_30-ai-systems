"""Train the trained-model AI modules for Systems 02–05.

All training data is generated (fictional) with documented relationships plus noise, so the
models learn realistic patterns without any real personal data. Each model is exported as plain
coefficients in original feature units with held-out test metrics, so the browser and the API can
score inputs without scikit-learn.

  02 Yield & Harvest Forecaster        – linear regression (tonnes/acre)
  03 ETA Prediction Model              – linear regression (minutes)
  04 Dropout Risk Early-Warning        – logistic regression
  05 Alternative Credit Scorer         – logistic regression (probability of repaying on time)

Usage (from backend/):  python -m app.ai_services.train_phase3
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import accuracy_score, mean_absolute_error, r2_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[3]
FRONT = ROOT / "frontend" / "src" / "systems"
HERE = Path(__file__).resolve().parent / "models"


def unscale(model, scaler):
    w = model.coef_.ravel() / scaler.scale_
    b = float(np.ravel(model.intercept_)[0] - np.sum(model.coef_.ravel() * scaler.mean_ / scaler.scale_))
    return w, b


def export(name: str, folder: str, payload: dict) -> None:
    HERE.mkdir(exist_ok=True)
    text = json.dumps(payload, indent=2)
    (HERE / f"{name}.json").write_text(text)
    dest = FRONT / folder
    if dest.exists():
        (dest / f"{name}.json").write_text(text)
    print(f"{name}: {payload['metrics']}")


def regression(name, folder, features, X, y, meta):
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=30)
    sc = StandardScaler().fit(X_tr)
    m = LinearRegression().fit(sc.transform(X_tr), y_tr)
    p = m.predict(sc.transform(X_te))
    resid_sd = float(np.std(y_te - p, ddof=1))
    w, b = unscale(m, sc)
    export(name, folder, {**meta, "features": features,
           "coefficients": {f: round(float(c), 6) for f, c in zip(features, w)}, "intercept": round(b, 6),
           "residual_sd": round(resid_sd, 4),
           "training": {"rows": len(y_tr), "test_rows": len(y_te), "data": "generated sample records (fictional)"},
           "metrics": {"r2": round(float(r2_score(y_te, p)), 3), "mae": round(float(mean_absolute_error(y_te, p)), 3)}})


def classifier(name, folder, features, X, y, meta, threshold=0.5):
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=30, stratify=y)
    sc = StandardScaler().fit(X_tr)
    m = LogisticRegression(max_iter=2000).fit(sc.transform(X_tr), y_tr)
    p = m.predict_proba(sc.transform(X_te))[:, 1]
    w, b = unscale(m, sc)
    export(name, folder, {**meta, "features": features,
           "coefficients": {f: round(float(c), 6) for f, c in zip(features, w)}, "intercept": round(b, 6),
           "threshold": threshold, "positive_rate": round(float(y.mean()), 3),
           "training": {"rows": len(y_tr), "test_rows": len(y_te), "data": "generated sample records (fictional)"},
           "metrics": {"accuracy": round(float(accuracy_score(y_te, (p >= threshold).astype(int))), 3),
                       "auc": round(float(roc_auc_score(y_te, p)), 3)}})


def main() -> None:
    rng = np.random.default_rng(30)

    # 02 Yield (t/acre) for maize: rainfall (mm, season), fertiliser (kg/acre), crop health (0–1), improved seed, plant density
    n = 3000
    rain = rng.normal(820, 180, n).clip(300, 1400)
    fert = rng.uniform(0, 120, n)
    health = rng.beta(6, 2, n)
    seed = rng.binomial(1, 0.5, n)
    weeding = rng.integers(1, 4, n)
    y = 0.25 + 0.0011 * rain - 0.00000045 * (rain - 850) ** 2 * 1000 / 1000 + 0.0062 * fert + 0.9 * health + 0.28 * seed + 0.07 * weeding
    y = (y + rng.normal(0, 0.18, n)).clip(0.2, 3.5)
    regression("yield_model", "s02-agriculture", ["season_rain_mm", "fertiliser_kg_acre", "crop_health", "improved_seed", "weedings"],
               np.column_stack([rain, fert, health, seed, weeding]), y,
               {"name": "Yield & Harvest Forecaster", "algorithm": "Linear regression (scikit-learn)", "unit": "tonnes per acre (maize)"})

    # 03 ETA (minutes) for urban deliveries
    n = 4000
    dist = rng.gamma(3, 6, n).clip(1, 120)
    stops = rng.integers(0, 12, n)
    peak = rng.binomial(1, 0.35, n)
    rainf = rng.binomial(1, 0.25, n)
    truck = rng.binomial(1, 0.4, n)
    y = 4 + 1.55 * dist + 6.5 * stops + 0.55 * dist * 0 + 14 * peak + 9 * rainf + 5 * truck
    y = (y + rng.normal(0, 7, n)).clip(3, None)
    regression("eta_model", "s03-logistics", ["distance_km", "remaining_stops", "peak_hour", "rain", "heavy_truck"],
               np.column_stack([dist, stops, peak, rainf, truck]), y,
               {"name": "ETA Prediction Model", "algorithm": "Linear regression (scikit-learn)", "unit": "minutes"})

    # 04 Dropout risk
    n = 3000
    attend = rng.beta(6, 2, n)               # attendance rate
    logins = rng.poisson(9, n).clip(0, 30)   # active days in last 30
    avg = rng.normal(62, 14, n).clip(10, 100)
    trend = rng.normal(0, 8, n)              # score change over last 3 quizzes
    late = rng.poisson(1.2, n).clip(0, 10)
    z = 2.2 - 3.6 * attend - 0.11 * logins - 0.035 * (avg - 60) - 0.07 * trend + 0.35 * late
    yb = rng.binomial(1, 1 / (1 + np.exp(-(z + rng.normal(0, 0.5, n)))))
    classifier("dropout_model", "s04-elearning", ["attendance_rate", "active_days_30", "average_score", "score_trend", "late_submissions"],
               np.column_stack([attend, logins, avg, trend, late]), yb,
               {"name": "Dropout Risk Early-Warning", "algorithm": "Logistic regression (scikit-learn)"}, threshold=0.5)

    # 05 Credit: probability of repaying on time
    n = 5000
    inflow = rng.lognormal(np.log(3500), 0.55, n)          # GHS / month mobile money inflow
    cv = rng.beta(2, 5, n)                                  # inflow volatility (coefficient of variation)
    months = rng.integers(3, 61, n)                         # months of MoMo history
    utility = rng.beta(7, 2, n)                             # share of utility bills paid on time
    debt = rng.beta(2, 6, n)                                # existing repayments / inflow
    z = -1.0 + 0.55 * np.log(inflow / 1000) - 2.4 * cv + 0.025 * months + 2.6 * utility - 3.2 * debt
    yb = rng.binomial(1, 1 / (1 + np.exp(-(z + rng.normal(0, 0.6, n)))))
    classifier("credit_model", "s05-microfinance", ["log_monthly_inflow_k", "inflow_volatility", "months_history", "utility_on_time", "debt_ratio"],
               np.column_stack([np.log(inflow / 1000), cv, months, utility, debt]), yb,
               {"name": "Alternative Credit Scorer", "algorithm": "Logistic regression (scikit-learn)",
                "score_scale": "300 + 550 × P(repay on time)"}, threshold=0.5)


if __name__ == "__main__":
    main()
