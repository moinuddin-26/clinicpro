"""Generate a realistic historical clinic dataset for analysis.

The clinic app itself stores live data in the browser. For the data-science
layer we need a longer history (12 months) with enough signal to model, so this
script creates a reproducible synthetic dataset that follows real clinic
patterns:

* no-shows increase with booking lead time, prior no-shows and long travel
  distance, and decrease when a reminder is sent;
* Mondays and early mornings are busier, weekends are quiet;
* revenue follows attendance, with a mix of consultation fees, lab tests and
  medicines.

Run:  python analytics/generate_dataset.py
Output: data/clinic_appointments.csv
"""

from __future__ import annotations

import csv
import random
from datetime import date, datetime, timedelta
from pathlib import Path

SEED = 42
ROWS = 2600
START = date(2025, 11, 1)
END = date(2026, 10, 31)

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "clinic_appointments.csv"

DOCTORS = [
    ("Dr. Ananya Sharma", "General Physician", 600),
    ("Dr. Rohan Mehta", "Cardiologist", 1200),
    ("Dr. Priya Nair", "Dermatologist", 900),
    ("Dr. Vikram Desai", "Orthopedic Surgeon", 1000),
    ("Dr. Sneha Kulkarni", "Pediatrician", 750),
]

REASONS = [
    "Fever & infection",
    "Routine check-up",
    "Follow-up visit",
    "Skin condition",
    "Body / joint pain",
    "Blood pressure review",
    "Child vaccination",
    "Diabetes review",
    "Allergy",
    "Lab report review",
]

PAYMENT_METHODS = ["Cash", "Card", "UPI", "Insurance"]

HOURS = [9, 9, 10, 10, 11, 11, 12, 14, 15, 15, 16, 17, 17, 18]


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def sigmoid(x: float) -> float:
    return 1.0 / (1.0 + 2.718281828 ** (-x))


def pick_doctor(rng: random.Random) -> tuple[str, str, int]:
    # General physician and pediatrician see more walk-ins than specialists.
    weights = [0.34, 0.17, 0.18, 0.16, 0.15]
    return rng.choices(DOCTORS, weights=weights, k=1)[0]


def main() -> None:
    rng = random.Random(SEED)
    rows: list[dict[str, object]] = []
    span = (END - START).days

    for i in range(ROWS):
        # Weight appointment dates toward weekdays and busier months.
        while True:
            offset = rng.randint(0, span)
            day = START + timedelta(days=offset)
            if day.weekday() < 5 or rng.random() < 0.25:
                break

        doctor, specialty, fee = pick_doctor(rng)
        hour = rng.choice(HOURS)
        minute = rng.choice([0, 0, 0, 30])

        # Booking lead time: most patients book a few days ahead.
        lead_days = int(clamp(rng.gauss(6.0, 5.2), 0, 30))

        age = int(clamp(rng.gauss(38, 17), 2, 88))
        if specialty == "Pediatrician":
            age = int(clamp(rng.gauss(8, 3.5), 1, 16))

        gender = rng.choices(["Female", "Male", "Other"], weights=[0.51, 0.47, 0.02], k=1)[0]
        first_visit = rng.random() < 0.34
        reminder = rng.random() < 0.72
        distance = round(clamp(rng.gauss(6.4, 4.8), 0.4, 34), 1)
        prior_no_shows = rng.choices([0, 0, 0, 0, 1, 1, 2, 3], k=1)[0]
        reason = rng.choices(
            REASONS,
            weights=[0.2, 0.16, 0.17, 0.1, 0.11, 0.08, 0.05, 0.06, 0.04, 0.03],
            k=1,
        )[0]

        # --- No-show probability model -------------------------------------
        logit = -1.55
        logit += 0.11 * lead_days                       # long waits hurt
        logit += 0.62 * prior_no_shows                  # history is the strongest signal
        logit += 0.06 * max(0.0, distance - 8)          # far away -> harder to attend
        logit += 0.30 if first_visit else 0.0           # new patients drop out more
        logit -= 0.85 if reminder else 0.0              # reminders clearly help
        logit += 0.22 if hour <= 9 else 0.0             # early slots are missed more
        logit += 0.18 if day.weekday() == 0 else 0.0    # Monday effect
        logit -= 0.12 if 30 <= age <= 60 else 0.0       # working-age adults attend
        logit += 0.10 if reason == "Follow-up visit" else 0.0
        probability = sigmoid(logit + rng.gauss(0, 0.12))
        showed_up = rng.random() > clamp(probability, 0.02, 0.85)

        # --- Money ---------------------------------------------------------
        # Seasonal demand: winter months see more respiratory/lab work.
        month_index = day.month
        season_boost = 1.0 + 0.22 * (1 if month_index in (11, 12, 1, 2) else 0)
        growth_boost = 1.0 + 0.35 * (offset / span)  # clinic is growing through the year
        test_pool = [0, 0, 0, 450, 750, 1200] if rng.random() < 0.85 * season_boost * growth_boost else [450, 750]
        tests = rng.choice(test_pool) if showed_up else 0
        medicines = rng.choice([0, 0, 250, 320, 480, 620]) if showed_up else 0
        # Fees and add-on spend grow with clinic maturity and seasonal demand.
        value_boost = (1.0 + 0.30 * (offset / span)) * season_boost
        billed = round((fee + tests + medicines) * value_boost) if showed_up else 0
        if showed_up:
            paid = billed if rng.random() < 0.86 else 0
        else:
            billed = 0
            paid = 0
        method = rng.choices(PAYMENT_METHODS, weights=[0.3, 0.28, 0.35, 0.07], k=1)[0] if paid else ""

        booked_on = day - timedelta(days=lead_days)
        rows.append(
            {
                "appointment_id": f"APT{100000 + i}",
                "patient_id": f"PAT{rng.randint(1000, 1450)}",
                "appointment_date": day.isoformat(),
                "appointment_time": f"{hour:02d}:{minute:02d}",
                "booked_on": booked_on.isoformat(),
                "lead_days": lead_days,
                "age": age,
                "gender": gender,
                "doctor": doctor,
                "specialty": specialty,
                "reason_category": reason,
                "is_first_visit": int(first_visit),
                "reminder_sent": int(reminder),
                "distance_km": distance,
                "prior_no_shows": prior_no_shows,
                "consultation_fee": fee,
                "showed_up": int(showed_up),
                "amount_billed": billed,
                "amount_paid": paid,
                "payment_method": method,
            }
        )

    rows.sort(key=lambda r: (str(r["appointment_date"]), str(r["appointment_time"])))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

    no_show_rate = 1 - sum(int(r["showed_up"]) for r in rows) / len(rows)
    print(f"Wrote {len(rows)} appointments to {OUT}")
    print(f"Date range: {rows[0]['appointment_date']} -> {rows[-1]['appointment_date']}")
    print(f"Overall no-show rate: {no_show_rate:.1%}")
    print(f"Generated at {datetime.now():%Y-%m-%d %H:%M}")


if __name__ == "__main__":
    main()
