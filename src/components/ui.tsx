import type { ReactNode } from "react";

const palettes = [
  "bg-brand-100 text-brand-800",
  "bg-sage-200 text-sage-800",
  "bg-ink-200 text-ink-700",
  "bg-brand-100 text-brand-800",
  "bg-ink-200 text-ink-700",
  "bg-sage-100 text-sage-800",
];

function hashIndex(value: string, len: number): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) % 9973;
  return hash % len;
}

export function Avatar({
  name,
  size = "md",
  className = "",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  const palette = palettes[hashIndex(name, palettes.length)];
  const sizes = {
    sm: "h-8 w-8 text-[11px]",
    md: "h-10 w-10 text-xs",
    lg: "h-14 w-14 text-base",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide ${palette} ${sizes[size]} ${className}`}
      aria-hidden="true"
    >
      {initials || "?"}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    scheduled: "bg-sage-100 text-sage-800 ring-sage-600/20",
    completed: "bg-sage-600/12 text-sage-800 ring-sage-600/25",
    cancelled: "bg-[#fdeaea] text-[#a8322a] ring-[#a8322a]/20",
    paid: "bg-sage-600/12 text-sage-800 ring-sage-600/25",
    pending: "bg-brand-100 text-brand-800 ring-brand-600/20",
  };
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span className={`chip ring-1 ring-inset ${map[status] ?? "bg-ink-100 text-ink-600 ring-ink-300/30"}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-100 text-ink-400">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-ink-800">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-ink-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-[24px] font-semibold leading-tight tracking-tight text-ink-900 sm:text-[28px]">{title}</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-ink-500">{description}</p>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = "",
  bodyClassName = "",
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`card min-w-0 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-ink-200/70 px-5 py-3.5">
          <div>
            {title && <h2 className="font-display text-[15px] font-semibold text-ink-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[11px] text-ink-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
