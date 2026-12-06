"""Server-side scoring of the trained models (the same coefficient files the browser uses).

Each model JSON holds coefficients in original units, so scoring is a dot product: identical to
frontend/src/systems/model.ts, which the parity test checks.
"""
from __future__ import annotations

import json
import math
from pathlib import Path


class ModelError(ValueError):
    pass


class ModelRegistry:
    def __init__(self, dirs: list[Path]):
        self.models: dict[str, dict] = {}
        for d in dirs:
            for f in sorted(d.glob("*_model.json")):
                self.models[f.stem.removesuffix("_model")] = json.loads(f.read_text(encoding="utf-8"))

    def catalogue(self) -> list[dict]:
        return [
            {"id": k, "name": m["name"], "algorithm": m["algorithm"], "kind": "classifier" if "threshold" in m else "regression",
             "features": m["features"], "metrics": m["metrics"], "unit": m.get("unit"), "threshold": m.get("threshold")}
            for k, m in sorted(self.models.items())
        ]

    def predict(self, model_id: str, features: dict) -> dict:
        m = self.models.get(model_id)
        if m is None:
            raise ModelError(f"Unknown model '{model_id}'")
        if not isinstance(features, dict):
            raise ModelError("'features' must be an object")
        missing = [f for f in m["features"] if f not in features]
        extra = [k for k in features if k not in m["features"]]
        if missing or extra:
            raise ModelError(f"Missing features: {missing}; unexpected: {extra}")
        x = {}
        for f in m["features"]:
            v = features[f]
            if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
                raise ModelError(f"Feature '{f}' must be a finite number")
            x[f] = float(v)
        parts = sorted(({"feature": f, "value": x[f], "effect": m["coefficients"][f] * x[f]} for f in m["features"]), key=lambda p: -abs(p["effect"]))
        z = m["intercept"] + sum(p["effect"] for p in parts)
        out = {"model": model_id, "name": m["name"], "contributions": parts}
        if "threshold" in m:
            p = 1 / (1 + math.exp(-z))
            out.update(probability=p, threshold=m["threshold"], flagged=p >= m["threshold"])
        else:
            sd = m.get("residual_sd", 0)
            out.update(prediction=z, low=z - 1.28 * sd, high=z + 1.28 * sd, unit=m.get("unit"))
        return out
