# Model Card — ClinicPro

Generated: 2026-11-18 21:01
Dataset: 2600 appointments, 2025-11-01 to 2026-10-31

## 1. Appointment no-show classifier

**Goal:** flag appointments likely to be missed so the front desk can call and confirm them.

**Model:** Random Forest (320 trees, max depth 9, balanced class weights) inside a
scikit-learn pipeline with one-hot encoding for categorical fields.

**Inputs:** booking lead time, patient age, distance, previous no-shows, first visit,
reminder sent, appointment hour, weekday, specialty, gender, visit reason.

| Metric | Value |
| --- | --- |
| Accuracy | 68.8% |
| ROC AUC | 0.702 |
| Precision (no-show) | 53.8% |
| Recall (no-show) | 51.6% |
| F1 (no-show) | 0.527 |

Train / test rows: 1950 / 650 (75/25 stratified split).

**Confusion matrix (test set):**

|  | Predicted attended | Predicted no-show |
| --- | --- | --- |
| Actually attended | 334 | 97 |
| Actually no-show | 106 | 113 |

**Top drivers:**

- `prior_no_shows` — 21.6%
- `lead_days` — 19.7%
- `distance_km` — 12.0%
- `age` — 11.2%
- `hour` — 6.6%
- `reminder_sent` — 6.0%
- `weekday_num` — 5.7%
- `is_first_visit` — 3.4%

## 2. Monthly revenue trend + forecast

**Model:** linear regression on monthly collections (Ordinary Least Squares).

| Metric | Value |
| --- | --- |
| Mean absolute error | ₹12,385 |
| R² on history | 0.698 |
| Average monthly change | ₹760 |

Next 3 months forecast:

- Nov 26: ₹234,796
- Dec 26: ₹263,920
- Jan 27: ₹271,834

## 3. Notes and limits

- This is a demonstration pipeline; it uses a reproducible synthetic history, not real patient data.
- Swap `data/clinic_appointments.csv` for real exports to retrain on live numbers.
- No patient identifiers are used as model features.
- Re-run `python analytics/analyze.py` after updating the data to refresh the app's Analytics page.
