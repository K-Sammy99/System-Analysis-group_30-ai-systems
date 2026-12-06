"""Train the trained-model AI modules for Systems 11–15 on generated (fictional) data.

  11 Non-Technical Loss Detector  – logistic regression: meter is being bypassed / tampered
  11 Grid Load Forecaster         – linear regression: feeder load (MW) for an hour tomorrow
  13 Bin Fill-Rate Forecaster     – linear regression: fill gained per day (% of bin)
  14 Claim Fraud Scorer           – logistic regression: claim later confirmed fraudulent
  15 Ticket Sales Forecaster      – linear regression: final share of capacity sold
  15 Scalper & Bot Detector       – logistic regression: purchase session is automated / scalping

System 12 (legal) uses transparent rules and retrieval only; it has no trained model.

Usage (from backend/):  python -m app.ai_services.train_phase5
"""
from __future__ import annotations

import numpy as np

from .train_phase3 import classifier, regression


def sigmoid(z):
    return 1 / (1 + np.exp(-z))


def main() -> None:
    rng = np.random.default_rng(55)

    # 11 meter tampering (non-technical loss)
    n = 4000
    ratio_own = rng.normal(1.0, 0.18, n).clip(0.05, 1.8)       # this month / own 6-month average
    ratio_nb = rng.lognormal(0, 0.35, n).clip(0.05, 3)         # vs median of similar homes on the transformer
    zero_days = rng.poisson(0.6, n).clip(0, 30)                # days with zero reading
    tamper = rng.poisson(0.15, n).clip(0, 6)                   # meter cover / magnetic alerts
    night_ratio = rng.normal(0.9, 0.2, n).clip(0.1, 2)         # night use / day use
    z = -2.4 - 4.2 * (ratio_own - 1) - 2.2 * (ratio_nb - 1) + 0.35 * zero_days + 1.1 * tamper - 0.8 * (night_ratio - 0.9)
    yb = rng.binomial(1, sigmoid(z + rng.normal(0, 0.5, n)))
    classifier("theft_model", "s11-energy", ["usage_vs_own_history", "usage_vs_neighbours", "zero_reading_days", "tamper_alerts", "night_day_ratio"],
               np.column_stack([ratio_own, ratio_nb, zero_days, tamper, night_ratio]), yb,
               {"name": "Non-Technical Loss Detector", "algorithm": "Logistic regression (scikit-learn)"}, threshold=0.4)

    # 11 feeder load (MW) for one hour
    n = 5000
    yest = rng.gamma(9, 0.9, n).clip(2, 20)                    # same hour yesterday
    temp = rng.normal(30, 3, n)                                # °C
    evening = rng.binomial(1, 5 / 24, n)                       # 18:00–22:59
    weekend = rng.binomial(1, 2 / 7, n)
    holiday = rng.binomial(1, 0.04, n)
    y = 0.9 + 0.78 * yest + 0.16 * (temp - 30) + 1.6 * evening - 0.55 * weekend - 0.7 * holiday + rng.normal(0, 0.55, n)
    regression("load_model", "s11-energy", ["same_hour_yesterday_mw", "temperature_c", "evening_peak", "weekend", "public_holiday"],
               np.column_stack([yest, temp, evening, weekend, holiday]), y.clip(0.5, None),
               {"name": "Grid Load Forecaster", "algorithm": "Linear regression (scikit-learn)", "unit": "MW"})

    # 13 daily fill gained by a communal bin
    n = 3000
    hh = rng.integers(5, 90, n)                                # households served
    commercial = rng.binomial(1, 0.3, n)
    market = rng.binomial(1, 1 / 7, n)
    rainy = rng.binomial(1, 0.4, n)
    festive = rng.binomial(1, 0.08, n)
    y = 2.0 + 0.42 * hh + 9 * commercial + 12 * market + 3 * rainy + 10 * festive + rng.normal(0, 3.5, n)
    regression("bin_fill_model", "s13-waste", ["households_served", "commercial_area", "market_day", "rainy_season", "festive_period"],
               np.column_stack([hh, commercial, market, rainy, festive]), y.clip(0.5, 100),
               {"name": "Bin Fill-Rate Forecaster", "algorithm": "Linear regression (scikit-learn)", "unit": "% of bin per day"})

    # 14 motor claim fraud
    n = 5000
    days_on = rng.gamma(2, 180, n).clip(1, 2000)               # days since policy start
    claim_ratio = rng.beta(2, 8, n)                            # claim / vehicle value
    prior = rng.poisson(0.3, n)                                # claims in last 2 years
    report_delay = rng.gamma(1.2, 3, n).clip(0, 90)            # days to report
    night = rng.binomial(1, 0.25, n)
    police = rng.binomial(1, 0.6, n)                           # police report filed
    z = -2.1 - 0.004 * (days_on - 60) + 4.5 * (claim_ratio - 0.2) + 0.55 * prior + 0.05 * report_delay + 0.7 * night - 0.9 * police
    yb = rng.binomial(1, sigmoid(z + rng.normal(0, 0.4, n)))
    classifier("fraud_model", "s14-insurance", ["days_since_policy_start", "claim_to_value_ratio", "prior_claims_2y", "days_to_report", "night_incident", "police_report"],
               np.column_stack([days_on, claim_ratio, prior, report_delay, night, police]), yb,
               {"name": "Claim Fraud Scorer", "algorithm": "Logistic regression (scikit-learn)"}, threshold=0.3)

    # 15 final share of capacity sold
    n = 3000
    days_left = rng.integers(0, 61, n)
    sold = (rng.beta(2, 3, n) * (1 - days_left / 90)).clip(0, 1)
    followers = rng.gamma(2, 150, n).clip(5, 2000)             # headliner followers (thousands)
    price = rng.choice([50, 80, 120, 200, 350, 500], n)        # GHS
    weekend = rng.binomial(1, 0.55, n)
    y = 0.18 + 0.62 * sold + 0.0045 * days_left + 0.00012 * followers - 0.00035 * price + 0.07 * weekend + rng.normal(0, 0.05, n)
    regression("attendance_model", "s15-events", ["share_sold_now", "days_to_event", "headliner_followers_k", "ticket_price_ghs", "weekend"],
               np.column_stack([sold, days_left, followers, price, weekend]), y.clip(0.02, 1),
               {"name": "Ticket Sales Forecaster", "algorithm": "Linear regression (scikit-learn)", "unit": "share of capacity sold"})

    # 15 automated / scalping purchase sessions
    n = 5000
    secs = rng.lognormal(4.2, 0.6, n).clip(1, 900)             # seconds from page load to checkout
    qty = rng.choice([1, 2, 3, 4], n, p=[0.35, 0.4, 0.15, 0.1])
    accounts = rng.poisson(0.2, n) + 1                         # accounts seen on this device today
    ip_orders = rng.poisson(0.4, n)                            # orders from this IP in the last hour
    pointer = rng.poisson(40, n)                               # mouse / touch events before checkout
    z = -0.6 - 0.03 * (secs - 20) + 0.5 * (qty - 2) + 0.9 * (accounts - 1) + 0.6 * ip_orders - 0.06 * (pointer - 10)
    yb = rng.binomial(1, sigmoid(z + rng.normal(0, 0.4, n)))
    classifier("bot_model", "s15-events", ["seconds_to_checkout", "tickets_in_order", "accounts_on_device", "orders_from_ip_last_hour", "pointer_events"],
               np.column_stack([secs, qty, accounts, ip_orders, pointer]), yb,
               {"name": "Scalper & Bot Detector", "algorithm": "Logistic regression (scikit-learn)"}, threshold=0.5)


if __name__ == "__main__":
    main()
