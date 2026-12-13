import {
  ArrowRight,
  CalendarClock,
  CalendarPlus,
  IndianRupee,
  Stethoscope,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Avatar, PageHeader, SectionCard, StatusBadge } from "../components/ui";
import { useClinic } from "../store/clinic-store";
import {
  addDays,
  formatDate,
  formatTime,
  invoiceTotal,
  money,
  parseISO,
  todayISO,
} from "../lib/utils";

function StatCard({
  label,
  value,
  hint,
  icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  tone: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium text-ink-500">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>{icon}</span>
      </div>
      <p className="mt-3 font-display text-[26px] font-semibold tracking-tight text-ink-900">{value}</p>
      <p className="mt-1 text-[11px] font-medium text-ink-400">{hint}</p>
    </div>
  );
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function Dashboard() {
  const { patients, appointments, doctors, invoices, patientById, doctorById } = useClinic();
  const today = todayISO();

  const todaysAppointments = appointments
    .filter((a) => a.date === today)
    .sort((a, b) => a.time.localeCompare(b.time));

  const pendingToday = todaysAppointments.filter((a) => a.status === "scheduled").length;
  const completedToday = todaysAppointments.filter((a) => a.status === "completed").length;

  const thisMonth = today.slice(0, 7);
  const monthInvoices = invoices.filter((i) => i.date.startsWith(thisMonth));
  const monthRevenue = monthInvoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + invoiceTotal(i).total, 0);
  const outstanding = invoices
    .filter((i) => i.status === "pending")
    .reduce((sum, i) => sum + invoiceTotal(i).total, 0);

  const newThisMonth = patients.filter((p) => p.registeredAt.startsWith(thisMonth)).length;

  // Revenue for last 7 days
  const chartData = Array.from({ length: 7 }, (_, idx) => {
    const iso = addDays(today, -(6 - idx));
    const total = invoices
      .filter((i) => i.date === iso && i.status === "paid")
      .reduce((sum, i) => sum + invoiceTotal(i).total, 0);
    return {
      day: parseISO(iso).toLocaleDateString("en-IN", { weekday: "short" }),
      revenue: total,
    };
  });
  const weekTotal = chartData.reduce((s, d) => s + d.revenue, 0);

  const upcoming = appointments
    .filter((a) => a.date > today && a.status === "scheduled")
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 4);

  const doctorLoad = doctors.map((d) => ({
    doctor: d,
    count: appointments.filter((a) => a.doctorId === d.id && a.date === today && a.status !== "cancelled")
      .length,
  })).sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${greeting()}, Mohammed Moinuddin`}
        description={`Here's what's happening at the clinic on ${formatDate(today)}.`}
        action={
          <>
            <Link to="/patients?new=1" className="btn-secondary">
              <UserPlus size={16} />
              Add patient
            </Link>
            <Link to="/appointments?new=1" className="btn-primary">
              <CalendarPlus size={16} />
              Book appointment
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Today's appointments"
          value={String(todaysAppointments.length)}
          hint={`${pendingToday} waiting · ${completedToday} completed`}
          icon={<CalendarClock size={16} />}
          tone="bg-sage-100 text-sage-800"
        />
        <StatCard
          label="Total patients"
          value={String(patients.length)}
          hint={`+${newThisMonth} new this month`}
          icon={<Users size={16} />}
          tone="bg-brand-100 text-brand-700"
        />
        <StatCard
          label="Revenue this month"
          value={money(monthRevenue)}
          hint={`${monthInvoices.length} invoices billed`}
          icon={<IndianRupee size={16} />}
          tone="bg-sage-100 text-sage-600"
        />
        <StatCard
          label="Outstanding"
          value={money(outstanding)}
          hint={`${invoices.filter((i) => i.status === "pending").length} unpaid invoices`}
          icon={<TrendingUp size={16} />}
          tone="bg-ink-100 text-ink-600"
        />
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-3">
        <SectionCard
          title="Today's schedule"
          subtitle={`${todaysAppointments.length} appointments`}
          className="xl:col-span-2"
          action={
            <Link to="/appointments" className="text-xs font-semibold text-brand-700 hover:underline">
              View all
            </Link>
          }
        >
          {todaysAppointments.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-ink-500">
              No appointments booked for today.
            </div>
          ) : (
            <ul className="divide-y divide-ink-100">
              {todaysAppointments.slice(0, 6).map((a) => {
                const patient = patientById(a.patientId);
                const doctor = doctorById(a.doctorId);
                return (
                  <li key={a.id} className="flex items-center gap-3 px-5 py-3 transition hover:bg-ink-50/60">
                    <div className="w-16 shrink-0">
                      <p className="text-xs font-semibold text-ink-800">{formatTime(a.time)}</p>
                    </div>
                    <Avatar name={patient?.name ?? "Unknown"} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-900">{patient?.name ?? "Deleted patient"}</p>
                      <p className="truncate text-xs text-ink-500">{a.reason}</p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-xs font-medium text-ink-700">{doctor?.name ?? "—"}</p>
                      <p className="text-[11px] text-ink-400">{doctor?.room}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Upcoming" subtitle="Next scheduled visits">
          {upcoming.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-500">Nothing scheduled ahead.</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {upcoming.map((a) => {
                const patient = patientById(a.patientId);
                return (
                  <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-ink-50 text-ink-700">
                      <span className="text-[10px] font-semibold uppercase leading-none">
                        {parseISO(a.date).toLocaleDateString("en-IN", { month: "short" })}
                      </span>
                      <span className="text-xs font-bold leading-tight">{a.date.slice(8, 10)}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-900">{patient?.name}</p>
                      <p className="truncate text-xs text-ink-500">{formatTime(a.time)} · {a.reason}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-3">
        <SectionCard
          title="Collected last 7 days"
          subtitle={`${money(weekTotal)} across ${chartData.length} days`}
          className="xl:col-span-2"
          bodyClassName="px-2 pb-3 pt-4"
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2559d0" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#2559d0" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#dde4ee" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: "#94a3bd", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#94a3bd", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={52}
                  tickFormatter={(v: number) => (v === 0 ? "0" : `${Math.round(v / 1000)}k`)}
                />
                <Tooltip
                  formatter={(v) => [money(Number(v)), "Collected"]}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #c2cde0",
                    fontSize: 12,
                    boxShadow: "0 8px 24px -12px rgba(23,27,36,.25)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2559d0"
                  strokeWidth={2.2}
                  fill="url(#rev)"
                  dot={{ r: 3, fill: "#fff", stroke: "#2559d0", strokeWidth: 2 }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Doctor load today" subtitle="Scheduled consultations">
          <ul className="space-y-3 px-5 py-4">
            {doctorLoad.map(({ doctor, count }) => (
              <li key={doctor.id}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-800">{doctor.name}</span>
                  <span className="text-ink-400">{count}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, (count / Math.max(1, todaysAppointments.length)) * 100)}%`,
                      backgroundColor: doctor.color,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <div className="surface-texture relative flex flex-col items-start justify-between gap-3 overflow-hidden rounded-xl bg-ink-900 p-5 text-ink-50 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink-50/10 text-brand-300">
            <Stethoscope size={20} />
          </span>
          <div>
            <p className="text-sm font-semibold">Need to add a doctor or update schedules?</p>
            <p className="mt-0.5 text-xs text-ink-50/60">
              Manage specialties, consultation fees and available days.
            </p>
          </div>
        </div>
        <Link
          to="/doctors"
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-brand-400"
        >
          Manage doctors <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}
