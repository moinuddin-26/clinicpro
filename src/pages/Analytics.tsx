import {
  AlertTriangle,
  Brain,
  CalendarCheck,
  ChartSpline,
  CircleDollarSign,
  Info,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader, SectionCard } from "../components/ui";
import { analytics } from "../lib/analytics";
import { money } from "../lib/utils";

const { kpis, monthly, weekday, hourly, doctors, drivers, noShowModel, revenueModel, revenueSeries, insights } =
  analytics;

const tooltipStyle = {
  borderRadius: 8,
  border: "1px solid #c2cde0",
  fontSize: 12,
  background: "#ffffff",
  boxShadow: "0 8px 24px -12px rgba(36,28,20,.35)",
};

function Kpi({
  label,
  value,
  hint,
  icon,
  accent = false,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className={`card p-4 ${accent ? "border-brand-300/70 bg-brand-50/60" : ""}`}>
      <div className="flex items-start justify-between">
        <span className="eyebrow">{label}</span>
        <span className="text-ink-400">{icon}</span>
      </div>
      <p className="mt-2.5 font-display text-[25px] font-semibold tracking-tight text-ink-900">{value}</p>
      <p className="mt-1 text-[11px] leading-snug text-ink-500">{hint}</p>
    </div>
  );
}

function RateBar({
  label,
  value,
  max,
  detail,
}: {
  label: string;
  value: number;
  max: number;
  detail?: string;
}) {
  const pct = Math.max(2, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-ink-700">{label}</span>
        <span className="shrink-0 text-xs font-semibold text-ink-900">
          {value}%{detail ? <span className="ml-1.5 font-normal text-ink-400">{detail}</span> : null}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
        <div
          className="h-full rounded-full bg-brand-500"
          style={{ width: `${pct}%`, opacity: 0.45 + 0.55 * (value / max) }}
        />
      </div>
    </div>
  );
}

export function Analytics() {
  const [showCharts, setShowCharts] = useState(false);

  const maxLead = Math.max(...drivers.byLeadTime.map((d) => d.noShowRate), 1);
  const maxPrior = Math.max(...drivers.byPriorNoShows.map((d) => d.noShowRate), 1);

  const confusion = noShowModel.confusionMatrix;
  const cmTotal = confusion.trueNegative + confusion.falsePositive + confusion.falseNegative + confusion.truePositive;

  const insightIcon = {
    warn: <AlertTriangle size={16} className="text-brand-700" />,
    action: <Target size={16} className="text-ink-700" />,
    good: <CalendarCheck size={16} className="text-sage-600" />,
    info: <Info size={16} className="text-ink-500" />,
  };

  const modelRows = [
    { label: "Accuracy", value: `${(noShowModel.accuracy * 100).toFixed(1)}%`, hint: "of all test appointments classified correctly" },
    { label: "ROC AUC", value: noShowModel.rocAuc.toFixed(3), hint: "ranking quality, 0.5 = random" },
    { label: "Precision", value: `${(noShowModel.precision * 100).toFixed(1)}%`, hint: "of flagged visits actually missed" },
    { label: "Recall", value: `${(noShowModel.recall * 100).toFixed(1)}%`, hint: "of real no-shows we caught" },
    { label: "F1 score", value: noShowModel.f1.toFixed(3), hint: "balance of precision and recall" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analytics"
        description={`Data science layer — ${kpis.totalAppointments.toLocaleString("en-IN")} appointments analysed with Python (pandas + scikit-learn), ${new Date(
          `${kpis.periodStart}T00:00:00`,
        ).toLocaleDateString("en-IN", { month: "short", year: "numeric" })} to ${new Date(
          `${kpis.periodEnd}T00:00:00`,
        ).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}.`}
        action={
          <span className="chip bg-sage-100 text-sage-800 ring-1 ring-inset ring-sage-600/20">
            <Sparkles size={12} />
            Model run {kpis.generatedAt}
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi
          label="Appointments"
          value={kpis.totalAppointments.toLocaleString("en-IN")}
          hint={`${kpis.uniquePatients} patients across ${kpis.uniqueDoctors} doctors`}
          icon={<CalendarCheck size={16} />}
        />
        <Kpi
          label="Attendance rate"
          value={`${kpis.attendanceRate}%`}
          hint={`${kpis.attended.toLocaleString("en-IN")} attended, ${kpis.noShows.toLocaleString("en-IN")} missed`}
          icon={<Users size={16} />}
        />
        <Kpi
          label="Revenue lost to no-shows"
          value={money(kpis.revenueLost)}
          hint="consultation fees not collected"
          icon={<AlertTriangle size={16} />}
          accent
        />
        <Kpi
          label="Next month forecast"
          value={money(revenueModel.nextMonthRevenue)}
          hint={`trend model R² ${revenueModel.r2}`}
          icon={<CircleDollarSign size={16} />}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {insights.map((insight) => (
          <div key={insight.title} className="card flex gap-3 p-4">
            <span className="mt-0.5 shrink-0">{insightIcon[insight.tone]}</span>
            <div>
              <p className="text-[13px] font-semibold leading-snug text-ink-900">{insight.title}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-500">{insight.body}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <SectionCard
          title="Monthly collections"
          subtitle={`${money(kpis.revenueCollected)} collected in the period`}
          className="xl:col-span-2"
          bodyClassName="px-2 pb-3 pt-4"
        >
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthly} margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="anRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2559d0" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#2559d0" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#dde4ee" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#94a3bd", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: "#94a3bd", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [money(Number(v)), "Collected"]}
                />
                <Area type="monotone" dataKey="revenue" stroke="#2559d0" strokeWidth={2.2} fill="url(#anRev)" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="No-show drivers" subtitle="Where missed visits concentrate" bodyClassName="space-y-3.5 px-5 py-4">
          {drivers.byLeadTime.map((row) => (
            <RateBar
              key={row.bucket}
              label={`Booked ${row.bucket.toLowerCase()}`}
              value={row.noShowRate}
              max={maxLead}
              detail={`${row.appointments}`}
            />
          ))}
          <div className="rule my-1" />
          {drivers.byReminder.map((row) => (
            <RateBar
              key={row.reminder}
              label={row.reminder}
              value={row.noShowRate}
              max={maxLead}
              detail={`${row.appointments}`}
            />
          ))}
          <div className="rule my-1" />
          {drivers.byPriorNoShows.map((row) => (
            <RateBar
              key={row.prior}
              label={`${row.prior} previous no-show${row.prior === "1" ? "" : "s"}`}
              value={row.noShowRate}
              max={maxPrior}
              detail={`${row.appointments}`}
            />
          ))}
        </SectionCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard
          title="Revenue trend and forecast"
          subtitle={`Linear trend + seasonality model · MAPE ${revenueModel.mape}%`}
          bodyClassName="px-2 pb-3 pt-4"
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={[
                  ...revenueSeries.map((r) => ({ label: r.label, actual: r.revenue, trend: r.trend })),
                  ...revenueModel.forecast.map((r) => ({ label: r.label, forecast: r.revenue })),
                ]}
                margin={{ top: 4, right: 16, bottom: 0, left: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#dde4ee" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#94a3bd", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: "#94a3bd", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => money(Number(v))} />
                <Line type="monotone" dataKey="actual" stroke="#2559d0" strokeWidth={2.4} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="trend" stroke="#94a3bd" strokeWidth={1.6} strokeDasharray="4 4" dot={false} />
                <Line
                  type="monotone"
                  dataKey="forecast"
                  stroke="#31837c"
                  strokeWidth={2.2}
                  strokeDasharray="5 4"
                  dot={{ r: 3, fill: "#ffffff", stroke: "#31837c", strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="px-4 pb-1 text-[11px] text-ink-400">
            Dotted grey = fitted trend · dashed green = next 3 months forecast
          </p>
        </SectionCard>

        <SectionCard
          title="No-show classifier"
          subtitle={`Random Forest · ${noShowModel.trainRows} train / ${noShowModel.testRows} test rows`}
          bodyClassName="px-5 py-4"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {modelRows.map((m) => (
              <div key={m.label} className="rounded-lg border border-ink-200 bg-ink-50/70 px-2.5 py-2">
                <p className="text-[10px] font-medium uppercase tracking-wide text-ink-400">{m.label}</p>
                <p className="font-display text-base font-semibold text-ink-900">{m.value}</p>
              </div>
            ))}
          </div>

          <p className="mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
            Top signals
          </p>
          <div className="space-y-2">
            {noShowModel.features.map((f) => (
              <div key={f.name} className="flex items-center gap-2.5">
                <span className="w-32 shrink-0 truncate text-[11px] text-ink-600">
                  {f.name.replace(/_/g, " ")}
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                  <div
                    className="h-full rounded-full bg-sage-600"
                    style={{ width: `${Math.min(100, (f.importance / noShowModel.features[0].importance) * 100)}%` }}
                  />
                </div>
                <span className="w-9 shrink-0 text-right text-[10px] tabular-nums text-ink-400">
                  {(f.importance * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-ink-200 bg-ink-50/70 p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
              Confusion matrix · {cmTotal} test visits
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-center text-[11px]">
              <div className="rounded-md bg-white px-2 py-2 ring-1 ring-ink-200/70">
                <p className="font-display text-sm font-semibold text-sage-600">{confusion.trueNegative}</p>
                <p className="text-ink-400">attended ✓</p>
              </div>
              <div className="rounded-md bg-white px-2 py-2 ring-1 ring-ink-200/70">
                <p className="font-display text-sm font-semibold text-ink-500">{confusion.falsePositive}</p>
                <p className="text-ink-400">false alarm</p>
              </div>
              <div className="rounded-md bg-white px-2 py-2 ring-1 ring-ink-200/70">
                <p className="font-display text-sm font-semibold text-ink-500">{confusion.falseNegative}</p>
                <p className="text-ink-400">missed no-show</p>
              </div>
              <div className="rounded-md bg-brand-50 px-2 py-2 ring-1 ring-brand-200">
                <p className="font-display text-sm font-semibold text-brand-700">{confusion.truePositive}</p>
                <p className="text-brand-800/70">no-show caught</p>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard title="Load by weekday" subtitle="Appointments booked per day of week" bodyClassName="px-2 pb-3 pt-4">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={weekday} margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dde4ee" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#94a3bd", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#94a3bd", fontSize: 10 }} axisLine={false} tickLine={false} width={38} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="appointments" fill="#93b8fb" radius={[4, 4, 0, 0]} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Load by hour" subtitle="Peak consulting hours" bodyClassName="px-2 pb-3 pt-4">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={hourly} margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dde4ee" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#94a3bd", fontSize: 9 }} axisLine={false} tickLine={false} interval={1} />
                <YAxis tick={{ fill: "#94a3bd", fontSize: 10 }} axisLine={false} tickLine={false} width={38} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="appointments" fill="#31837c" radius={[4, 4, 0, 0]} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Doctor performance"
        subtitle="Appointments, no-show rate and collections by doctor"
        bodyClassName="overflow-x-auto"
        action={
          <span className="hidden items-center gap-1 text-[11px] text-ink-400 sm:flex">
            <TrendingUp size={13} /> sorted by revenue
          </span>
        }
      >
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-ink-200/70 text-left text-[10px] uppercase tracking-[0.08em] text-ink-400">
              <th className="px-5 py-2.5 font-semibold">Doctor</th>
              <th className="px-3 py-2.5 text-right font-semibold">Visits</th>
              <th className="px-3 py-2.5 text-right font-semibold">No-show</th>
              <th className="px-3 py-2.5 text-right font-semibold">Avg fee</th>
              <th className="px-5 py-2.5 text-right font-semibold">Collected</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {doctors.map((d) => (
              <tr key={d.doctor} className="transition hover:bg-ink-50/60">
                <td className="px-5 py-2.5">
                  <p className="text-[13px] font-medium text-ink-900">{d.doctor}</p>
                  <p className="text-[11px] text-ink-400">{d.specialty}</p>
                </td>
                <td className="px-3 py-2.5 text-right text-xs tabular-nums text-ink-700">{d.appointments}</td>
                <td className="px-3 py-2.5 text-right text-xs tabular-nums text-ink-700">{d.noShowRate}%</td>
                <td className="px-3 py-2.5 text-right text-xs tabular-nums text-ink-500">{money(d.avgFee)}</td>
                <td className="px-5 py-2.5 text-right text-xs font-semibold tabular-nums text-ink-900">
                  {money(d.revenue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </SectionCard>

      <SectionCard
        title="Python charts for your report"
        subtitle="Generated by matplotlib in analytics/analyze.py"
        action={
          <button type="button" className="btn-secondary !px-2.5 !py-1 text-xs" onClick={() => setShowCharts((v) => !v)}>
            <ChartSpline size={14} />
            {showCharts ? "Hide" : "Show charts"}
          </button>
        }
        bodyClassName="px-5 py-4"
      >
        <div className="flex items-start gap-3 rounded-lg border border-ink-200 bg-ink-50/60 p-3">
          <Brain size={18} className="mt-0.5 shrink-0 text-ink-500" />
          <p className="text-[11.5px] leading-relaxed text-ink-600">
            The numbers above come from a Python pipeline: <code className="rounded bg-white px-1">generate_dataset.py</code>{" "}
            builds the history and <code className="rounded bg-white px-1">analyze.py</code> runs pandas summaries,
            a scikit-learn Random Forest for no-show prediction and a regression model for revenue. Re-run
            <code className="mx-1 rounded bg-white px-1">npm run analytics</code> to refresh this page and the PNG
            files.
          </p>
        </div>
        {showCharts && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {analytics.charts.map((chart) => (
              <figure key={chart.file} className="overflow-hidden rounded-lg border border-ink-200 bg-white">
                <img
                  src={`./analytics/${chart.file}`}
                  alt={chart.title}
                  className="w-full"
                  loading="lazy"
                />
                <figcaption className="border-t border-ink-100 px-3 py-2 text-[11px] text-ink-500">
                  {chart.title}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
