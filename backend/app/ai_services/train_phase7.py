"""Train the trained-model AI module for System 21 on generated (fictional) data.

  21 Grade Forecaster – linear regression: final course mark (0–100) from coursework so far

Usage (from backend/):  python -m app.ai_services.train_phase7
"""
from __future__ import annotations

import numpy as np

from .train_phase3 import regression


def main() -> None:
    rng = np.random.default_rng(77)
    n = 3000
    ability = rng.normal(0, 1, n)
    assign = (62 + 12 * ability + rng.normal(0, 8, n)).clip(0, 100)       # assignment average %
    quiz = (58 + 14 * ability + rng.normal(0, 10, n)).clip(0, 100)        # quiz average %
    attend = (80 + 8 * ability + rng.normal(0, 10, n)).clip(20, 100)      # attendance %
    lessons = (70 + 12 * ability + rng.normal(0, 15, n)).clip(0, 100)     # lessons completed %
    late = rng.poisson(np.clip(1.2 - 0.6 * ability, 0.1, None))           # late submissions
    y = -8 + 0.38 * assign + 0.3 * quiz + 0.14 * attend + 0.12 * lessons - 1.5 * late + rng.normal(0, 6, n)
    regression("grade_model", "s21-online-learning", ["assignment_avg", "quiz_avg", "attendance_pct", "lessons_completed_pct", "late_submissions"],
               np.column_stack([assign, quiz, attend, lessons, late]), y.clip(0, 100),
               {"name": "Grade Forecaster", "algorithm": "Linear regression (scikit-learn)", "unit": "final mark (%)"})


if __name__ == "__main__":
    main()
