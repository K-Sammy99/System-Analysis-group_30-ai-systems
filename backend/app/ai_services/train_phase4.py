"""Train the trained-model AI modules for Systems 06–10 on generated (fictional) data.

  06 Ingredient Prep Forecaster   – linear regression: covers (diners) per service
  07 Attrition Risk Predictor     – logistic regression: leaves within 12 months
  08 Automated Valuation Model    – linear regression on log(monthly rent, GHS)
  09 Equipment Failure Predictor  – logistic regression: failure within 24 hours
  10 Occupancy Forecaster         – linear regression: occupancy rate for a night

Usage (from backend/):  python -m app.ai_services.train_phase4
"""
from __future__ import annotations

import numpy as np

from .train_phase3 import classifier, regression


def main() -> None:
    rng = np.random.default_rng(31)

    # 06 covers per dinner service
    n = 2500
    dow = rng.integers(0, 7, n)
    weekend = np.isin(dow, [4, 5]).astype(int)          # Fri, Sat
    payday = rng.binomial(1, 0.12, n)
    holiday = rng.binomial(1, 0.05, n)
    rain = rng.binomial(1, 0.3, n)
    promo = rng.binomial(1, 0.15, n)
    lastweek = rng.normal(120, 25, n).clip(40, 220)
    y = 18 + 0.62 * lastweek + 34 * weekend + 22 * payday + 40 * holiday - 17 * rain + 15 * promo + rng.normal(0, 9, n)
    regression("covers_model", "s06-restaurant", ["same_day_last_week", "weekend", "payday", "public_holiday", "rain", "promotion"],
               np.column_stack([lastweek, weekend, payday, holiday, rain, promo]), y.clip(10, None),
               {"name": "Ingredient Prep Forecaster", "algorithm": "Linear regression (scikit-learn)", "unit": "covers per dinner service"})

    # 07 attrition within 12 months
    n = 3000
    tenure = rng.gamma(2, 2, n).clip(0.2, 20)
    overtime = rng.gamma(2, 4, n).clip(0, 40)            # hours per month
    sat = rng.beta(5, 3, n) * 5                          # 0–5 survey
    since_raise = rng.integers(0, 49, n)                 # months
    commute = rng.gamma(2, 15, n).clip(5, 150)           # minutes
    z = -0.9 - 0.12 * tenure + 0.06 * overtime - 0.75 * (sat - 3) + 0.03 * since_raise + 0.008 * commute
    yb = rng.binomial(1, 1 / (1 + np.exp(-(z + rng.normal(0, 0.5, n)))))
    classifier("attrition_model", "s07-recruitment", ["tenure_years", "overtime_hours_month", "satisfaction_1_5", "months_since_raise", "commute_minutes"],
               np.column_stack([tenure, overtime, sat, since_raise, commute]), yb,
               {"name": "Attrition Risk Predictor", "algorithm": "Logistic regression (scikit-learn)"})

    # 08 monthly rent (GHS) in Accra, modelled on the log scale
    n = 4000
    beds = rng.integers(1, 5, n)
    sqm = (40 + beds * 28 + rng.normal(0, 15, n)).clip(25, 260)
    prime = rng.binomial(1, 0.3, n)                      # East Legon / Airport / Cantonments
    dist = rng.gamma(2.5, 5, n).clip(1, 45)              # km to Accra CBD
    furnished = rng.binomial(1, 0.35, n)
    backup = rng.binomial(1, 0.5, n)                     # generator / water reserve
    age = rng.integers(0, 30, n)
    logp = 7.4 + 0.13 * beds + 0.0055 * sqm + 0.45 * prime - 0.013 * dist + 0.22 * furnished + 0.12 * backup - 0.006 * age + rng.normal(0, 0.15, n)
    regression("avm_model", "s08-real-estate", ["bedrooms", "floor_area_sqm", "prime_area", "km_to_cbd", "furnished", "backup_power_water", "building_age_years"],
               np.column_stack([beds, sqm, prime, dist, furnished, backup, age]), logp,
               {"name": "Automated Valuation Model", "algorithm": "Linear regression on log rent (scikit-learn)", "unit": "log(GHS per month)"})

    # 09 failure within 24 h for filling-line motors
    n = 5000
    vib = rng.gamma(4, 0.9, n)                           # mm/s RMS
    temp = rng.normal(62, 7, n)                          # °C bearing
    current = rng.normal(11, 1.4, n)                     # A
    hours = rng.integers(0, 2000, n)                     # since maintenance
    z = -9.4 + 0.75 * vib + 0.065 * (temp - 50) + 0.25 * (current - 10) + 0.0011 * hours
    yb = rng.binomial(1, 1 / (1 + np.exp(-(z + rng.normal(0, 0.4, n)))))
    classifier("failure_model", "s09-manufacturing", ["vibration_rms_mm_s", "bearing_temp_c", "motor_current_a", "hours_since_service"],
               np.column_stack([vib, temp, current, hours]), yb,
               {"name": "Equipment Failure Predictor", "algorithm": "Logistic regression (scikit-learn)"}, threshold=0.3)

    # 10 occupancy for a future night
    n = 3000
    lead = rng.integers(0, 91, n)                        # days ahead
    weekend = rng.binomial(1, 2 / 7, n)
    event = rng.binomial(1, 0.12, n)                     # conference / festival in town
    peak = rng.binomial(1, 0.33, n)                      # Dec–Jan, Easter, PANAFEST season
    booked = (rng.beta(2, 3, n) * (1 - lead / 120)).clip(0, 1)  # share already booked
    y = 0.22 + 0.55 * booked + 0.0012 * lead + 0.09 * weekend + 0.16 * event + 0.1 * peak + rng.normal(0, 0.05, n)
    regression("occupancy_model", "s10-hotel", ["days_ahead", "share_booked", "weekend", "city_event", "peak_season"],
               np.column_stack([lead, booked, weekend, event, peak]), y.clip(0.05, 1),
               {"name": "Occupancy Forecaster", "algorithm": "Linear regression (scikit-learn)", "unit": "occupancy share (0–1)"})


if __name__ == "__main__":
    main()
