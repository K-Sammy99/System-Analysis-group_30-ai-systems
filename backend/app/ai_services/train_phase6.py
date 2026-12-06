"""Train the trained-model AI modules for Systems 16–20 on generated (fictional) data.

  16 Drug Demand Forecaster        – linear regression: units dispensed next week
  17 Member Churn Predictor        – logistic regression: cancels within 60 days
  18 Material Consumption Model    – linear regression: cement bags used per day
  18 Project Delay Predictor       – logistic regression: milestone finishes late
  19 Slot Demand Forecaster        – linear regression: share of chairs booked in a slot
  20 Commodity Price Model         – linear regression: wholesale price per crate (GHS)
  20 Spoilage Risk Model           – logistic regression: load arrives with > 10% spoiled

Usage (from backend/):  python -m app.ai_services.train_phase6
"""
from __future__ import annotations

import numpy as np

from .train_phase3 import classifier, regression


def sigmoid(z):
    return 1 / (1 + np.exp(-z))


def main() -> None:
    rng = np.random.default_rng(66)

    # 16 weekly units dispensed for one drug
    n = 3000
    last = rng.gamma(4, 12, n).clip(2, 250)
    rainy = rng.binomial(1, 0.45, n)                    # malaria season
    harmattan = rng.binomial(1, 0.25, n)                # dust / flu season
    antimalarial = rng.binomial(1, 0.2, n)
    month_end = rng.binomial(1, 0.25, n)
    y = 2 + 0.8 * last + 22 * rainy * antimalarial + 3 * rainy + 4 * harmattan + 5 * month_end + rng.normal(0, 5, n)
    regression("demand_model", "s16-pharmacy", ["units_last_week", "rainy_season", "harmattan", "antimalarial_in_rainy_season", "month_end"],
               np.column_stack([last, rainy, harmattan, rainy * antimalarial, month_end]), y.clip(0, None),
               {"name": "Drug Demand Forecaster", "algorithm": "Linear regression (scikit-learn)", "unit": "units per week"})

    # 17 member cancels within 60 days
    n = 4000
    visits = rng.poisson(8, n).clip(0, 30)              # visits in last 30 days
    trend = rng.normal(0, 3, n)                         # change vs previous 30 days
    tenure = rng.gamma(2, 4, n).clip(0.2, 60)           # months
    trainer = rng.binomial(1, 0.3, n)
    classes = rng.poisson(2, n)                         # group classes last 30 days
    z = 0.4 - 0.22 * visits - 0.25 * trend - 0.03 * tenure - 0.9 * trainer - 0.25 * classes
    yb = rng.binomial(1, sigmoid(z + rng.normal(0, 0.4, n)))
    classifier("churn_model", "s17-fitness", ["visits_last_30d", "visit_change", "tenure_months", "has_trainer", "classes_last_30d"],
               np.column_stack([visits, trend, tenure, trainer, classes]), yb,
               {"name": "Member Churn Predictor", "algorithm": "Logistic regression (scikit-learn)"}, threshold=0.4)

    # 18 cement bags used per day
    n = 3000
    area = rng.gamma(3, 40, n).clip(10, 600)            # m² of work planned today
    concreting = rng.binomial(1, 0.35, n)
    blockwork = rng.binomial(1, 0.4, n) * (1 - concreting)
    workers = rng.integers(4, 40, n)
    rain = rng.binomial(1, 0.25, n)
    y = 3 + 0.09 * area + 0.22 * area * concreting / 2 + 0.05 * area * blockwork + 0.4 * workers - 9 * rain + rng.normal(0, 4, n)
    regression("material_model", "s18-construction", ["area_planned_m2", "concrete_area_m2", "blockwork_area_m2", "workers_on_site", "rain"],
               np.column_stack([area, area * concreting, area * blockwork, workers, rain]), y.clip(0, None),
               {"name": "Material Consumption Forecaster", "algorithm": "Linear regression (scikit-learn)", "unit": "50 kg cement bags per day"})

    # 18 milestone finishes late
    n = 3000
    gap = rng.normal(0, 8, n)                           # planned % complete − actual % complete
    rain_days = rng.poisson(3, n)                       # last 4 weeks
    late_del = rng.poisson(1, n)                        # late material deliveries
    changes = rng.poisson(0.8, n)                       # change orders
    crew = rng.normal(0, 10, n)                         # crew size change %
    z = -1.6 + 0.16 * gap + 0.12 * rain_days + 0.45 * late_del + 0.35 * changes - 0.03 * crew
    yb = rng.binomial(1, sigmoid(z + rng.normal(0, 0.4, n)))
    classifier("delay_model", "s18-construction", ["schedule_gap_pct", "rain_days_4w", "late_deliveries_4w", "change_orders", "crew_change_pct"],
               np.column_stack([gap, rain_days, late_del, changes, crew]), yb,
               {"name": "Project Delay Predictor", "algorithm": "Logistic regression (scikit-learn)"}, threshold=0.5)

    # 19 share of chairs booked in a one-hour slot
    n = 4000
    weekend = rng.binomial(1, 2 / 7, n)
    evening = rng.binomial(1, 0.3, n)                   # 17:00–20:00
    morning = rng.binomial(1, 0.3, n) * (1 - evening)  # 08:00–11:00
    payday = rng.binomial(1, 0.15, n)
    festive = rng.binomial(1, 0.1, n)
    y = 0.35 + 0.3 * weekend + 0.2 * evening - 0.15 * morning + 0.12 * payday + 0.2 * festive + rng.normal(0, 0.08, n)
    regression("slot_model", "s19-salon", ["weekend", "evening", "weekday_morning", "payday_week", "festive_season"],
               np.column_stack([weekend, evening, morning * (1 - weekend), payday, festive]), y.clip(0, 1),
               {"name": "Slot Demand Forecaster", "algorithm": "Linear regression (scikit-learn)", "unit": "share of chairs booked"})

    # 20 wholesale tomato price per crate (GHS)
    n = 3000
    last = rng.normal(900, 250, n).clip(300, 1800)
    lean = rng.binomial(1, 0.4, n)                      # lean season (Mar–Jun)
    imports = rng.binomial(1, 0.3, n)                   # supply from Burkina Faso arriving
    rain = rng.normal(80, 40, n).clip(0, 250)           # mm last month
    festive = rng.binomial(1, 0.1, n)
    y = 120 + 0.82 * last + 160 * lean - 110 * imports + 0.4 * rain + 90 * festive + rng.normal(0, 55, n)
    regression("price_model", "s20-agribusiness", ["price_last_week", "lean_season", "imports_arriving", "rainfall_mm_last_month", "festive_period"],
               np.column_stack([last, lean, imports, rain, festive]), y.clip(150, None),
               {"name": "Commodity Price Advisor", "algorithm": "Linear regression (scikit-learn)", "unit": "GHS per crate (52 kg)"})

    # 20 load arrives with > 10% spoiled
    n = 4000
    hours = rng.gamma(3, 3, n).clip(1, 40)
    temp = rng.normal(30, 4, n)                         # °C in the load
    ripe = rng.beta(2, 2, n)                            # ripeness at loading 0–1
    crates = rng.binomial(1, 0.5, n)                    # plastic crates (vs sacks / baskets)
    cold = rng.binomial(1, 0.25, n)
    z = -4.2 + 0.12 * hours + 0.12 * (temp - 25) + 2.4 * ripe - 0.9 * crates - 1.4 * cold
    yb = rng.binomial(1, sigmoid(z + rng.normal(0, 0.4, n)))
    classifier("spoilage_model", "s20-agribusiness", ["hours_in_transit", "load_temp_c", "ripeness_0_1", "plastic_crates", "refrigerated"],
               np.column_stack([hours, temp, ripe, crates, cold]), yb,
               {"name": "Spoilage Risk Model", "algorithm": "Logistic regression (scikit-learn)"}, threshold=0.3)


if __name__ == "__main__":
    main()
