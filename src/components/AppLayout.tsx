import {
  Activity,
  CalendarDays,
  LayoutDashboard,
  Menu,
  Plus,
  Receipt,
  Search,
  ChartSpline,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { todayISO } from "../lib/utils";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/appointments", label: "Appointments", icon: CalendarDays },
  { to: "/patients", label: "Patients", icon: Users },
  { to: "/doctors", label: "Doctors", icon: Stethoscope },
  { to: "/billing", label: "Billing", icon: Receipt },
  { to: "/analytics", label: "Analytics", icon: ChartSpline },
];

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 px-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white shadow-[0_1px_0_rgba(255,255,255,0.25)_inset]">
        <Activity size={18} strokeWidth={2.4} />
      </span>
      <span className="leading-tight">
        <span
          className={`block font-display text-[17px] font-semibold tracking-tight ${
            compact ? "text-ink-900" : "text-ink-50"
          }`}
        >
          ClinicPro
        </span>
        <span
          className={`block text-[10px] font-medium uppercase tracking-[0.14em] ${
            compact ? "text-ink-400" : "text-ink-50/40"
          }`}
        >
          Management
        </span>
      </span>
    </Link>
  );
}

function NavItems({ onNavigate, dark = false }: { onNavigate?: () => void; dark?: boolean }) {
  return (
    <nav className="flex flex-col gap-0.5">
      {nav.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? dark
                  ? "bg-ink-50/10 text-ink-50"
                  : "bg-brand-600 text-white"
                : dark
                  ? "text-ink-50/60 hover:bg-ink-50/5 hover:text-ink-50"
                  : "text-ink-600 hover:bg-ink-100 hover:text-ink-900"
            }`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && dark && (
                <span className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-brand-400" />
              )}
              <Icon
                size={17}
                className={
                  isActive
                    ? dark
                      ? "text-brand-300"
                      : "text-white"
                    : dark
                      ? "text-ink-50/35 group-hover:text-ink-50/70"
                      : "text-ink-400 group-hover:text-ink-600"
                }
              />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const activeLabel = nav.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)))?.label ?? "";

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="no-print sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col justify-between bg-ink-900 px-3 py-5 lg:flex">
        <div>
          <Brand />
          <div className="mt-9">
            <p className="eyebrow px-3 pb-2.5 text-ink-50/30">Workspace</p>
            <NavItems dark />
          </div>
        </div>
        <div className="rounded-lg border border-ink-50/10 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-300">Demo workspace</p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-50/45">
            Changes save in this browser. Reset anytime from Doctors → Data.
          </p>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="animate-overlay-in absolute inset-0 bg-ink-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="animate-panel-in absolute left-0 top-0 h-full w-72 bg-ink-900 p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button
                type="button"
                className="rounded-lg p-1.5 text-ink-50/50 hover:bg-ink-50/10 hover:text-ink-50"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-7">
              <NavItems dark onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-ink-200/80 bg-canvas/90 backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              className="rounded-lg p-2 text-ink-600 hover:bg-ink-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400 sm:inline">
              {activeLabel}
            </span>

            <form
              className="ml-auto hidden w-full max-w-xs items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-1.5 md:flex"
              onSubmit={(e) => {
                e.preventDefault();
                if (q.trim()) void navigate(`/patients?q=${encodeURIComponent(q.trim())}`);
              }}
            >
              <Search size={15} className="text-ink-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search patients…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-ink-400"
                aria-label="Search patients"
              />
            </form>

            <div className="ml-auto flex items-center gap-2 md:ml-0">
              <span className="hidden text-[11px] font-medium text-ink-500 sm:inline">
                {new Date(todayISO()).toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "2-digit",
                  month: "short",
                })}
              </span>
              <span className="hidden h-4 w-px bg-ink-300/60 sm:block" />
              <span className="hidden items-center gap-2 rounded-lg border border-ink-200 bg-white py-1 pl-1 pr-2.5 sm:flex">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ink-900 text-[10px] font-semibold text-ink-50">
                  MM
                </span>
                <span className="text-[11px] font-medium leading-tight text-ink-700">
                  Mohammed Moinuddin
                  <span className="block text-[9.5px] font-normal text-ink-400">Administrator</span>
                </span>
              </span>
              <Link to="/appointments?new=1" className="btn-primary !px-2.5 !py-1.5 text-xs sm:!px-3.5">
                <Plus size={15} />
                <span className="hidden sm:inline">New appointment</span>
                <span className="sm:hidden">Book</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:pb-10">{children}</main>

        {/* Mobile bottom nav */}
        <nav className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-ink-200 bg-white/95 backdrop-blur lg:hidden">
          <div className="grid grid-cols-6">
            {nav.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${
                    isActive ? "text-brand-700" : "text-ink-400"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={19} strokeWidth={isActive ? 2.4 : 1.9} />
                    {label}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
