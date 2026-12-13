"""Clinic analytics + machine learning pipeline.

Reads the appointment history, produces:
  * data/analytics.json   — everything the app's Analytics page renders
  * public/analytics/*.png — static charts for reports/screenshots
  * data/model_card.md   — a short model summary for the project report

Run:  python analytics/analyze.py
"""

from __future__ import annotations

import json
from datetime import date, datetime
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LinearRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    mean_absolute_error,
    r2_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ROOT = Path(__file__).resolve().parents[1]
CSV = ROOT / "data" / "clinic_appointments.csv"
OUT_JSON = ROOT / "data" / "analytics.json"
APP_JSON = ROOT / "src" / "data" / "analytics.json"
OUT_IMAGES = ROOT / "public" / "analytics"
MODEL_CARD = ROOT / "data" / "model_card.md"

# Warm editorial palette that matches the clinic app theme.
INK = "#172033"
INK_SOFT = "#6c7c99"
GRID = "#dde4ee"
BRAND = "#2559d0"
BRAND_LIGHT = "#93b8fb"
SAGE = "#31837c"

plt.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "font.size": 9,
        "axes.edgecolor": GRID,
        "axes.labelcolor": INK_SOFT,
        "axes.titlecolor": INK,
        "axes.titlesize": 10,
        "axes.titleweight": "bold",
        "xtick.color": INK_SOFT,
        "ytick.color": INK_SOFT,
        "figure.facecolor": "#ffffff",
        "axes.facecolor": "#ffffff",
        "savefig.facecolor": "#ffffff",
        "savefig.dpi": 160,
        "savefig.bbox": "tight",
    }
)


def money(value: float) -> int:
    return int(round(value))


def style_axes(ax: plt.Axes, grid_axis: str = "y") -> None:
    for side in ("top", "right"):
        ax.spines[side].set_visible(False)
    ax.grid(axis=grid_axis, color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)


def load() -> pd.DataFrame:
    df = pd.read_csv(CSV, parse_dates=["appointment_date", "booked_on"])
    df["month"] = df["appointment_date"].dt.to_period("M").astype(str)
    df["weekday"] = df["appointment_date"].dt.day_name()
    df["hour"] = df["appointment_time"].str.slice(0, 2).astype(int)
    df["no_show"] = 1 - df["showed_up"]
    df["visit_value"] = df["amount_paid"]
    return df


# --------------------------------------------------------------------------- #
# KPI + descriptive analytics
# --------------------------------------------------------------------------- #
def kpis(df: pd.DataFrame) -> dict:
    attended = df[df["showed_up"] == 1]
    return {
        "totalAppointments": int(len(df)),
        "attended": int(len(attended)),
        "noShows": int((df["no_show"] == 1).sum()),
        "noShowRate": round(float(df["no_show"].mean() * 100), 1),
        "attendanceRate": round(float(df["showed_up"].mean() * 100), 1),
        "avgLeadDays": round(float(df["lead_days"].mean()), 1),
        "revenueCollected": money(df["amount_paid"].sum()),
        "revenueLost": money(df.loc[df["no_show"] == 1, "consultation_fee"].sum()),
        "avgVisitValue": money(attended["amount_paid"].mean()) if len(attended) else 0,
        "uniquePatients": int(df["patient_id"].nunique()),
        "uniqueDoctors": int(df["doctor"].nunique()),
        "periodStart": str(df["appointment_date"].min().date()),
        "periodEnd": str(df["appointment_date"].max().date()),
        "generatedAt": datetime.now().strftime("%Y-%m-%d %H:%M"),
    }


def monthly(df: pd.DataFrame) -> list[dict]:
    grouped = df.groupby("month")
    out = []
    for month, g in grouped:
        out.append(
            {
                "month": month,
                "label": datetime.strptime(month, "%Y-%m").strftime("%b %y"),
                "appointments": int(len(g)),
                "attended": int(g["showed_up"].sum()),
                "noShows": int(g["no_show"].sum()),
                "noShowRate": round(float(g["no_show"].mean() * 100), 1),
                "revenue": money(g["amount_paid"].sum()),
            }
        )
    return out


def by_weekday(df: pd.DataFrame) -> list[dict]:
    order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    grouped = df.groupby("weekday").agg(
        appointments=("appointment_id", "count"),
        no_shows=("no_show", "sum"),
        revenue=("amount_paid", "sum"),
    )
    out = []
    for day in order:
        if day not in grouped.index:
            continue
        g = grouped.loc[day]
        out.append(
            {
                "day": day[:3],
                "appointments": int(g["appointments"]),
                "noShowRate": round(float(g["no_shows"] / g["appointments"] * 100), 1),
                "revenue": money(g["revenue"]),
            }
        )
    return out


def by_hour(df: pd.DataFrame) -> list[dict]:
    grouped = df.groupby("hour").agg(
        appointments=("appointment_id", "count"),
        no_shows=("no_show", "sum"),
    )
    return [
        {
            "hour": int(hour),
            "label": f"{hour:02d}:00",
            "appointments": int(g["appointments"]),
            "noShowRate": round(float(g["no_shows"] / g["appointments"] * 100), 1),
        }
        for hour, g in grouped.iterrows()
    ]


def by_doctor(df: pd.DataFrame) -> list[dict]:
    grouped = df.groupby(["doctor", "specialty"]).agg(
        appointments=("appointment_id", "count"),
        no_shows=("no_show", "sum"),
        revenue=("amount_paid", "sum"),
        avg_fee=("consultation_fee", "mean"),
    )
    out = []
    for (doctor, specialty), g in grouped.iterrows():
        out.append(
            {
                "doctor": str(doctor),
                "specialty": str(specialty),
                "appointments": int(g["appointments"]),
                "noShowRate": round(float(g["no_shows"] / g["appointments"] * 100), 1),
                "revenue": money(g["revenue"]),
                "avgFee": money(g["avg_fee"]),
            }
        )
    return sorted(out, key=lambda d: d["revenue"], reverse=True)


def by_reason(df: pd.DataFrame) -> list[dict]:
    grouped = df.groupby("reason_category").agg(
        appointments=("appointment_id", "count"),
        no_shows=("no_show", "sum"),
        revenue=("amount_paid", "sum"),
    )
    out = [
        {
            "reason": str(reason),
            "appointments": int(g["appointments"]),
            "noShowRate": round(float(g["no_shows"] / g["appointments"] * 100), 1),
            "revenue": money(g["revenue"]),
        }
        for reason, g in grouped.iterrows()
    ]
    return sorted(out, key=lambda d: d["appointments"], reverse=True)


def no_show_drivers(df: pd.DataFrame) -> dict:
    """Group no-show rate by the factors the clinic can actually act on."""
    lead_bins = pd.cut(
        df["lead_days"],
        bins=[-1, 0, 2, 7, 14, 30],
        labels=["Same day", "1–2 days", "3–7 days", "8–14 days", "15+ days"],
    )
    lead = (
        df.groupby(lead_bins, observed=True)["no_show"]
        .agg(["mean", "count"])
        .reset_index()
    )
    reminders = (
        df.groupby("reminder_sent")["no_show"].agg(["mean", "count"]).reset_index()
    )
    priors = (
        df.assign(prior=df["prior_no_shows"].clip(upper=2))
        .groupby("prior")["no_show"]
        .agg(["mean", "count"])
        .reset_index()
    )
    return {
        "byLeadTime": [
            {
                "bucket": str(row["lead_days"]),
                "noShowRate": round(float(row["mean"] * 100), 1),
                "appointments": int(row["count"]),
            }
            for _, row in lead.iterrows()
        ],
        "byReminder": [
            {
                "reminder": "Reminder sent" if int(row["reminder_sent"]) == 1 else "No reminder",
                "noShowRate": round(float(row["mean"] * 100), 1),
                "appointments": int(row["count"]),
            }
            for _, row in reminders.iterrows()
        ],
        "byPriorNoShows": [
            {
                "prior": "0" if int(row["prior"]) == 0 else ("1" if int(row["prior"]) == 1 else "2+"),
                "noShowRate": round(float(row["mean"] * 100), 1),
                "appointments": int(row["count"]),
            }
            for _, row in priors.iterrows()
        ],
    }


# --------------------------------------------------------------------------- #
# Machine learning
# --------------------------------------------------------------------------- #
FEATURES_NUM = ["lead_days", "age", "distance_km", "prior_no_shows", "is_first_visit", "reminder_sent", "hour", "weekday_num"]
FEATURES_CAT = ["specialty", "gender", "reason_category"]
TARGET_NO_SHOW = "no_show"


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["weekday_num"] = out["appointment_date"].dt.day_of_week
    return out


def train_no_show_model(df: pd.DataFrame) -> tuple[dict, Pipeline, pd.Series]:
    data = build_features(df)
    X = data[FEATURES_NUM + FEATURES_CAT]
    y = data[TARGET_NO_SHOW]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=7, stratify=y
    )

    pre = ColumnTransformer(
        [
            ("num", "passthrough", FEATURES_NUM),
            ("cat", OneHotEncoder(handle_unknown="ignore", drop="first"), FEATURES_CAT),
        ]
    )
    model = Pipeline(
        [
            ("prep", pre),
            (
                "clf",
                RandomForestClassifier(
                    n_estimators=320,
                    max_depth=9,
                    min_samples_leaf=6,
                    class_weight="balanced",
                    random_state=7,
                    n_jobs=-1,
                ),
            ),
        ]
    )
    model.fit(X_train, y_train)

    proba = model.predict_proba(X_test)[:, 1]
    pred = (proba >= 0.5).astype(int)
    report = classification_report(y_test, pred, output_dict=True, zero_division=0)
    cm = confusion_matrix(y_test, pred)

    feature_names = (
        FEATURES_NUM
        + list(
            model.named_steps["prep"]
            .named_transformers_["cat"]
            .get_feature_names_out(FEATURES_CAT)
        )
    )
    importances = model.named_steps["clf"].feature_importances_
    top = sorted(zip(feature_names, importances), key=lambda p: p[1], reverse=True)[:8]

    metrics = {
        "accuracy": round(float(accuracy_score(y_test, pred)), 3),
        "rocAuc": round(float(roc_auc_score(y_test, proba)), 3),
        "precision": round(float(report["1"]["precision"]), 3),
        "recall": round(float(report["1"]["recall"]), 3),
        "f1": round(float(report["1"]["f1-score"]), 3),
        "trainRows": int(len(X_train)),
        "testRows": int(len(X_test)),
        "confusionMatrix": {
            "trueNegative": int(cm[0][0]),
            "falsePositive": int(cm[0][1]),
            "falseNegative": int(cm[1][0]),
            "truePositive": int(cm[1][1]),
        },
        "features": [
            {"name": name.replace("cat__", "").replace("num__", ""), "importance": round(float(imp), 4)}
            for name, imp in top
        ],
    }
    return metrics, model, data


def _seasonal_design(months: pd.Series, idx: np.ndarray) -> np.ndarray:
    """Trend + yearly seasonal harmonics so the model can follow clinic seasonality."""
    month_numbers = pd.to_datetime(months.astype(str), format="%Y-%m").dt.month.to_numpy()
    angle = 2 * np.pi * month_numbers / 12
    return np.column_stack(
        [
            idx,
            np.sin(angle),
            np.cos(angle),
            np.sin(2 * angle),
            np.cos(2 * angle),
        ]
    )


def train_revenue_model(df: pd.DataFrame) -> tuple[dict, np.ndarray, list[dict]]:
    monthly_revenue = (
        df.groupby("month")["amount_paid"].sum().reset_index().sort_values("month")
    )
    monthly_revenue["idx"] = np.arange(len(monthly_revenue))
    X = _seasonal_design(monthly_revenue["month"], monthly_revenue["idx"].to_numpy())
    y = monthly_revenue["amount_paid"].to_numpy()

    model = LinearRegression().fit(X, y)
    fitted = model.predict(X)
    mae = float(mean_absolute_error(y, fitted))
    r2 = float(r2_score(y, fitted))

    # Forecast the next 3 months with the same seasonal design.
    last_period = pd.Period(monthly_revenue["month"].iloc[-1], freq="M")
    future_months = pd.Series([str(last_period + step) for step in range(1, 4)])
    future_idx = np.arange(len(monthly_revenue), len(monthly_revenue) + 3)
    future_pred = model.predict(_seasonal_design(future_months, future_idx))

    future = [
        {
            "month": month,
            "label": pd.Period(month, freq="M").strftime("%b %y"),
            "revenue": money(max(value, 0)),
        }
        for month, value in zip(future_months, future_pred)
    ]

    series = [
        {
            "month": str(row["month"]),
            "label": pd.Period(str(row["month"]), freq="M").strftime("%b %y"),
            "revenue": money(row["amount_paid"]),
            "trend": money(fit),
        }
        for (_, row), fit in zip(monthly_revenue.iterrows(), fitted)
    ]

    metrics = {
        "mae": money(mae),
        "mape": round(float(np.mean(np.abs((y - fitted) / np.maximum(y, 1))) * 100), 1),
        "r2": round(r2, 3),
        "slopePerMonth": money(float(model.coef_[0])),
        "forecast": future,
        "nextMonthRevenue": future[0]["revenue"] if future else 0,
        "features": ["month index (trend)", "annual seasonality (2 harmonics)"],
    }
    return metrics, y, series


def save_model_card(kpi: dict, no_show: dict, rev: dict) -> None:
    fc = no_show["confusionMatrix"]
    lines = [
        "# Model Card — ClinicPro",
        "",
        f"Generated: {kpi['generatedAt']}",
        f"Dataset: {kpi['totalAppointments']} appointments, {kpi['periodStart']} to {kpi['periodEnd']}",
        "",
        "## 1. Appointment no-show classifier",
        "",
        "**Goal:** flag appointments likely to be missed so the front desk can call and confirm them.",
        "",
        "**Model:** Random Forest (320 trees, max depth 9, balanced class weights) inside a",
        "scikit-learn pipeline with one-hot encoding for categorical fields.",
        "",
        "**Inputs:** booking lead time, patient age, distance, previous no-shows, first visit,",
        "reminder sent, appointment hour, weekday, specialty, gender, visit reason.",
        "",
        "| Metric | Value |",
        "| --- | --- |",
        f"| Accuracy | {no_show['accuracy']:.1%} |",
        f"| ROC AUC | {no_show['rocAuc']:.3f} |",
        f"| Precision (no-show) | {no_show['precision']:.1%} |",
        f"| Recall (no-show) | {no_show['recall']:.1%} |",
        f"| F1 (no-show) | {no_show['f1']:.3f} |",
        "",
        f"Train / test rows: {no_show['trainRows']} / {no_show['testRows']} (75/25 stratified split).",
        "",
        "**Confusion matrix (test set):**",
        "",
        "|  | Predicted attended | Predicted no-show |",
        "| --- | --- | --- |",
        f"| Actually attended | {fc['trueNegative']} | {fc['falsePositive']} |",
        f"| Actually no-show | {fc['falseNegative']} | {fc['truePositive']} |",
        "",
        "**Top drivers:**",
        "",
    ]
    for f in no_show["features"]:
        lines.append(f"- `{f['name']}` — {f['importance']:.1%}")
    lines += [
        "",
        "## 2. Monthly revenue trend + forecast",
        "",
        "**Model:** linear regression on monthly collections (Ordinary Least Squares).",
        "",
        "| Metric | Value |",
        "| --- | --- |",
        f"| Mean absolute error | ₹{rev['mae']:,} |",
        f"| R² on history | {rev['r2']:.3f} |",
        f"| Average monthly change | ₹{rev['slopePerMonth']:,} |",
        "",
        "Next 3 months forecast:",
        "",
    ]
    for f in rev["forecast"]:
        lines.append(f"- {f['label']}: ₹{f['revenue']:,}")
    lines += [
        "",
        "## 3. Notes and limits",
        "",
        "- This is a demonstration pipeline; it uses a reproducible synthetic history, not real patient data.",
        "- Swap `data/clinic_appointments.csv` for real exports to retrain on live numbers.",
        "- No patient identifiers are used as model features.",
        "- Re-run `python analytics/analyze.py` after updating the data to refresh the app's Analytics page.",
        "",
    ]
    MODEL_CARD.write_text("\n".join(lines), encoding="utf-8")


# --------------------------------------------------------------------------- #
# Charts
# --------------------------------------------------------------------------- #
def chart_monthly(monthly_rows: list[dict], out: Path) -> None:
    fig, ax1 = plt.subplots(figsize=(7.2, 3.1))
    labels = [m["label"] for m in monthly_rows]
    x = np.arange(len(labels))
    ax1.bar(x, [m["attended"] for m in monthly_rows], color=BRAND_LIGHT, label="Attended", width=0.62)
    ax1.bar(
        x,
        [m["noShows"] for m in monthly_rows],
        bottom=[m["attended"] for m in monthly_rows],
        color=INK,
        label="No-show",
        width=0.62,
    )
    ax1.set_xticks(x, labels, rotation=45, ha="right")
    ax1.set_ylabel("Appointments")
    ax1.set_title("Appointments per month")
    style_axes(ax1)
    ax1.legend(frameon=False, fontsize=8, loc="upper left")
    fig.savefig(out / "monthly_appointments.png")
    plt.close(fig)


def chart_revenue(series: list[dict], forecast: list[dict], out: Path) -> None:
    fig, ax = plt.subplots(figsize=(7.2, 3.1))
    labels = [s["label"] for s in series] + [f["label"] for f in forecast]
    hist = [s["revenue"] for s in series] + [np.nan] * len(forecast)
    fc = [np.nan] * len(series) + [f["revenue"] for f in forecast]
    x = np.arange(len(labels))
    ax.plot(x, hist, color=BRAND, linewidth=2.2, marker="o", markersize=3.5, label="Collected")
    ax.plot(x, fc, color=SAGE, linewidth=2, linestyle="--", marker="o", markersize=3.5, label="Forecast")
    ax.set_xticks(x, labels, rotation=45, ha="right")
    ax.set_ylabel("Revenue (₹)")
    ax.set_title("Monthly collections and 3-month forecast")
    style_axes(ax)
    ax.legend(frameon=False, fontsize=8)
    fig.savefig(out / "revenue_forecast.png")
    plt.close(fig)


def chart_weekday(rows: list[dict], out: Path) -> None:
    fig, ax = plt.subplots(figsize=(4.6, 2.9))
    ax.bar([r["day"] for r in rows], [r["appointments"] for r in rows], color=BRAND, width=0.6)
    ax.set_title("Load by weekday")
    ax.set_ylabel("Appointments")
    style_axes(ax)
    fig.savefig(out / "weekday_load.png")
    plt.close(fig)


def chart_hours(rows: list[dict], out: Path) -> None:
    fig, ax = plt.subplots(figsize=(4.6, 2.9))
    ax.bar([r["label"] for r in rows], [r["appointments"] for r in rows], color=SAGE, width=0.6)
    ax.set_title("Load by hour")
    ax.set_ylabel("Appointments")
    plt.setp(ax.get_xticklabels(), rotation=60, ha="right", fontsize=7)
    style_axes(ax)
    fig.savefig(out / "hourly_load.png")
    plt.close(fig)


def chart_importance(features: list[dict], out: Path) -> None:
    fig, ax = plt.subplots(figsize=(5.2, 3.0))
    names = [f["name"].replace("_", " ") for f in reversed(features)]
    values = [f["importance"] for f in reversed(features)]
    ax.barh(names, values, color=BRAND, height=0.6)
    ax.set_title("What predicts a no-show")
    ax.set_xlabel("Importance")
    style_axes(ax, grid_axis="x")
    fig.savefig(out / "no_show_drivers.png")
    plt.close(fig)


def main() -> None:
    df = load()
    OUT_IMAGES.mkdir(parents=True, exist_ok=True)

    kpi = kpis(df)
    monthly_rows = monthly(df)
    weekday_rows = by_weekday(df)
    hour_rows = by_hour(df)
    doctor_rows = by_doctor(df)
    reason_rows = by_reason(df)
    drivers = no_show_drivers(df)

    no_show_metrics, _, data = train_no_show_model(df)
    revenue_metrics, _, revenue_series = train_revenue_model(df)

    chart_monthly(monthly_rows, OUT_IMAGES)
    chart_revenue(revenue_series, revenue_metrics["forecast"], OUT_IMAGES)
    chart_weekday(weekday_rows, OUT_IMAGES)
    chart_hours(hour_rows, OUT_IMAGES)
    chart_importance(no_show_metrics["features"], OUT_IMAGES)

    payload = {
        "kpis": kpi,
        "monthly": monthly_rows,
        "weekday": weekday_rows,
        "hourly": hour_rows,
        "doctors": doctor_rows,
        "reasons": reason_rows,
        "drivers": drivers,
        "noShowModel": no_show_metrics,
        "revenueModel": revenue_metrics,
        "revenueSeries": revenue_series,
        "insights": build_insights(kpi, monthly_rows, drivers, doctor_rows, revenue_metrics),
        "charts": [
            {"title": "Appointments per month", "file": "monthly_appointments.png"},
            {"title": "Monthly collections & forecast", "file": "revenue_forecast.png"},
            {"title": "Load by weekday", "file": "weekday_load.png"},
            {"title": "Load by hour", "file": "hourly_load.png"},
            {"title": "No-show drivers", "file": "no_show_drivers.png"},
        ],
    }

    OUT_JSON.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    # The app imports this copy directly, so keep it in sync automatically.
    APP_JSON.parent.mkdir(parents=True, exist_ok=True)
    APP_JSON.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    save_model_card(kpi, no_show_metrics, revenue_metrics)

    print(f"Appointments analysed : {kpi['totalAppointments']}")
    print(f"Attendance rate       : {kpi['attendanceRate']}%  (no-show {kpi['noShowRate']}%)")
    print(f"No-show model         : accuracy {no_show_metrics['accuracy']:.1%}, ROC AUC {no_show_metrics['rocAuc']}")
    print(f"Revenue model         : R² {revenue_metrics['r2']}, MAE ₹{revenue_metrics['mae']:,}")
    print(f"Next month forecast   : ₹{revenue_metrics['nextMonthRevenue']:,}")
    print(f"Wrote {OUT_JSON.relative_to(ROOT)} and {len(payload['charts'])} charts")


def build_insights(kpi, monthly_rows, drivers, doctor_rows, revenue_metrics) -> list[dict]:
    lead = drivers["byLeadTime"]
    worst_lead = max(lead, key=lambda d: d["noShowRate"])
    best_lead = min(lead, key=lambda d: d["noShowRate"])
    reminder = drivers["byReminder"]
    with_reminder = next((r for r in reminder if r["reminder"] == "Reminder sent"), None)
    without = next((r for r in reminder if r["reminder"] == "No reminder"), None)
    top_doctor = doctor_rows[0] if doctor_rows else None
    last_month = monthly_rows[-1] if monthly_rows else None

    insights = [
        {
            "tone": "warn",
            "title": f"No-show rate is {kpi['noShowRate']}%",
            "body": (
                f"About 1 in {round(100 / max(kpi['noShowRate'], 1))} booked appointments is missed, costing roughly "
                f"₹{kpi['revenueLost']:,} in consultation fees over the period."
            ),
        },
        {
            "tone": "action",
            "title": f"Bookings {worst_lead['bucket'].lower()} ahead miss {worst_lead['noShowRate']}% of the time",
            "body": (
                f"Same-week bookings are far safer ({best_lead['bucket'].lower()} ahead: {best_lead['noShowRate']}%). "
                "Offer earlier slots to patients who book far in advance."
            ),
        },
    ]
    if with_reminder and without:
        insights.append(
            {
                "tone": "good",
                "title": "Reminders work",
                "body": (
                    f"Reminded patients miss {with_reminder['noShowRate']}% of visits vs "
                    f"{without['noShowRate']}% without a reminder. Keep reminders on for every booking."
                ),
            }
        )
    if top_doctor:
        insights.append(
            {
                "tone": "info",
                "title": f"{top_doctor['doctor']} brings the most revenue",
                "body": (
                    f"{top_doctor['appointments']} appointments and ₹{top_doctor['revenue']:,} collected, "
                    f"with a {top_doctor['noShowRate']}% no-show rate."
                ),
            }
        )
    if last_month and revenue_metrics.get("nextMonthRevenue"):
        insights.append(
            {
                "tone": "info",
                "title": f"Next month projected at ₹{revenue_metrics['nextMonthRevenue']:,}",
                "body": (
                    f"Last recorded month ({last_month['label']}) collected ₹{last_month['revenue']:,}. "
                    f"The trend model expects about ₹{revenue_metrics['slopePerMonth']:,} change per month."
                ),
            }
        )
    return insights


if __name__ == "__main__":
    main()
