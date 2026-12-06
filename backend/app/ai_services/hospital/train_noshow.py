"""Train the System 01 No-Show Predictor.

The training data is generated (fictional) bookings whose no-show behaviour follows patterns
reported for outpatient clinics: longer lead times, past no-shows, longer travel distance and
rain raise risk; SMS reminders lower it. The script fits a scikit-learn logistic regression,
evaluates it on a held-out 25% test set and exports coefficients in original units, so the
browser and the API can score bookings without scikit-learn installed.

Usage:  python -m app.ai_services.hospital.train_noshow   (from backend/)
Output: app/ai_services/hospital/noshow_model.json and the frontend copy.
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, roc_auc_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

FEATURES = ["lead_days", "prior_no_shows", "distance_km", "sms_opt_in", "specialist_clinic", "rain_forecast"]
SEED = 30


def generate(n: int = 6000, seed: int = SEED):
    rng = np.random.default_rng(seed)
    lead = rng.integers(0, 29, n)
    prior = rng.poisson(0.6, n).clip(0, 6)
    dist = rng.gamma(2.0, 6.0, n).clip(0.5, 60).round(1)
    sms = rng.binomial(1, 0.65, n)
    spec = rng.binomial(1, 0.35, n)
    rain = rng.binomial(1, 0.3, n)
    logit = -2.55 + 0.055 * lead + 0.62 * prior + 0.028 * dist - 0.85 * sms - 0.25 * spec + 0.45 * rain
    logit += rng.normal(0, 0.55, n)  # unobserved factors
    y = rng.binomial(1, 1 / (1 + np.exp(-logit)))
    X = np.column_stack([lead, prior, dist, sms, spec, rain]).astype(float)
    return X, y


def main() -> None:
    X, y = generate()
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=SEED, stratify=y)
    scaler = StandardScaler().fit(X_tr)
    clf = LogisticRegression(max_iter=1000).fit(scaler.transform(X_tr), y_tr)
    p = clf.predict_proba(scaler.transform(X_te))[:, 1]
    threshold = 0.35
    pred = (p >= threshold).astype(int)
    # Convert to original units: w_orig = w / sd, b_orig = b - sum(w * mean / sd)
    w = clf.coef_[0] / scaler.scale_
    b = float(clf.intercept_[0] - np.sum(clf.coef_[0] * scaler.mean_ / scaler.scale_))
    model = {
        "name": "No-Show Predictor",
        "algorithm": "Logistic regression (scikit-learn)",
        "features": FEATURES,
        "coefficients": {f: round(float(c), 5) for f, c in zip(FEATURES, w)},
        "intercept": round(b, 5),
        "threshold": threshold,
        "training": {"rows": int(len(y_tr)), "test_rows": int(len(y_te)), "no_show_rate": round(float(y.mean()), 3),
                      "data": "generated sample bookings (fictional)", "seed": SEED},
        "metrics": {
            "accuracy": round(float(accuracy_score(y_te, pred)), 3),
            "auc": round(float(roc_auc_score(y_te, p)), 3),
            "precision": round(float(precision_score(y_te, pred)), 3),
            "recall": round(float(recall_score(y_te, pred)), 3),
        },
    }
    here = Path(__file__).resolve().parent
    out = json.dumps(model, indent=2)
    (here / "noshow_model.json").write_text(out)
    front = here.parents[3] / "frontend" / "src" / "systems" / "s01-hospital" / "noshow_model.json"
    if front.parent.exists():
        front.write_text(out)
    print(out)


if __name__ == "__main__":
    main()
