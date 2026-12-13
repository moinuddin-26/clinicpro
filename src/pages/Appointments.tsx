import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { Avatar, EmptyState, PageHeader, SectionCard, StatusBadge } from "../components/ui";
import { Modal } from "../components/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import { useClinic } from "../store/clinic-store";
import type { Appointment, AppointmentStatus } from "../lib/types";
import {
  TIME_SLOTS,
  addDays,
  formatDate,
  formatTime,
  parseISO,
  todayISO,
  weekday,
} from "../lib/utils";

const statusFilters: Array<{ value: "all" | AppointmentStatus; label: string }> = [
  { value: "all", label: "All" },
  { value: "scheduled", label: "Scheduled" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function AppointmentEditor({
  open,
  onClose,
  appointment,
  defaults,
}: {
  open: boolean;
  onClose: () => void;
  appointment: Appointment | null;
  defaults: { date: string; patientId: string };
}) {
  const { patients, doctors, addAppointment, updateAppointment } = useClinic();
  const toast = useToast();
  const [form, setForm] = useState(() => ({
    patientId: appointment?.patientId ?? defaults.patientId ?? "",
    doctorId: appointment?.doctorId ?? "",
    date: appointment?.date ?? defaults.date,
    time: appointment?.time ?? "09:00",
    reason: appointment?.reason ?? "",
    status: (appointment?.status ?? "scheduled") as AppointmentStatus,
    notes: appointment?.notes ?? "",
  }));

  const selectedDoctor = doctors.find((d) => d.id === form.doctorId);

  const submit = () => {
    if (!form.patientId) return toast("Please select a patient", "error");
    if (!form.doctorId) return toast("Please select a doctor", "error");
    if (!form.reason.trim()) return toast("Add a reason for the visit", "error");
    const payload = { ...form, reason: form.reason.trim(), notes: form.notes.trim() };
    if (appointment) {
      updateAppointment({ ...appointment, ...payload });
      toast("Appointment updated");
    } else {
      addAppointment(payload);
      toast("Appointment booked");
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={appointment ? "Edit appointment" : "Book appointment"}
      description={appointment ? `${appointment.date} at ${formatTime(appointment.time)}` : "Pick a patient, doctor and time slot."}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={submit}>
            {appointment ? "Save changes" : "Confirm booking"}
          </button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="a-patient">Patient *</label>
          <select
            id="a-patient"
            className="field"
            value={form.patientId}
            onChange={(e) => setForm((f) => ({ ...f, patientId: e.target.value }))}
          >
            <option value="">Select a patient…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.phone}
              </option>
            ))}
          </select>
          {patients.length === 0 && (
            <p className="mt-1 text-xs text-brand-800">
              No patients yet — <Link to="/patients?new=1" className="underline">register one first</Link>.
            </p>
          )}
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="a-doctor">Doctor *</label>
          <select
            id="a-doctor"
            className="field"
            value={form.doctorId}
            onChange={(e) => setForm((f) => ({ ...f, doctorId: e.target.value }))}
          >
            <option value="">Select a doctor…</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.specialty}
              </option>
            ))}
          </select>
          {selectedDoctor && (
            <p className="mt-1 text-xs text-ink-500">
              {selectedDoctor.room} · Fee ₹{selectedDoctor.fee} · Available {selectedDoctor.days.join(", ")}
            </p>
          )}
        </div>
        <div>
          <label className="label" htmlFor="a-date">Date</label>
          <input
            id="a-date"
            type="date"
            className="field"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        </div>
        <div>
          <label className="label" htmlFor="a-time">Time slot</label>
          <select
            id="a-time"
            className="field"
            value={form.time}
            onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
          >
            {TIME_SLOTS.map((t) => (
              <option key={t} value={t}>
                {formatTime(t)}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="a-reason">Reason for visit *</label>
          <input
            id="a-reason"
            className="field"
            value={form.reason}
            onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
            placeholder="e.g. Fever and body ache"
          />
        </div>
        <div>
          <label className="label" htmlFor="a-status">Status</label>
          <select
            id="a-status"
            className="field"
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as AppointmentStatus }))}
          >
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="a-notes">Notes</label>
          <textarea
            id="a-notes"
            className="field min-h-20 resize-y"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Prescription, follow-up advice…"
          />
        </div>
      </div>
    </Modal>
  );
}

export function Appointments() {
  const { appointments, patients, doctors, doctorById, patientById, updateAppointment, deleteAppointment } =
    useClinic();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [date, setDate] = useState(todayISO());
  const [status, setStatus] = useState<"all" | AppointmentStatus>("all");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [localOpen, setLocalOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);

  const editorOpen = localOpen || params.get("new") === "1";
  const defaultPatient = editing ? editing.patientId : (params.get("patient") ?? "");
  const openEditor = (appointment: Appointment | null) => {
    setEditing(appointment);
    setLocalOpen(true);
  };

  const closeEditor = () => {
    setLocalOpen(false);
    setEditing(null);
    if (params.has("new") || params.has("patient")) {
      const next = new URLSearchParams(params);
      next.delete("new");
      next.delete("patient");
      setParams(next, { replace: true });
    }
  };

  const dayAppointments = useMemo(() => {
    return appointments
      .filter((a) => a.date === date)
      .filter((a) => (status === "all" ? true : a.status === status))
      .filter((a) => (doctorFilter ? a.doctorId === doctorFilter : true))
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [appointments, date, status, doctorFilter]);

  const dayCounts = useMemo(() => {
    const forDay = appointments.filter((a) => a.date === date);
    return {
      total: forDay.length,
      scheduled: forDay.filter((a) => a.status === "scheduled").length,
      completed: forDay.filter((a) => a.status === "completed").length,
      cancelled: forDay.filter((a) => a.status === "cancelled").length,
    };
  }, [appointments, date]);

  const weekStrip = Array.from({ length: 7 }, (_, i) => addDays(todayISO(), i - 2));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Appointment"
        description="Manage the daily schedule, update visit status and book new slots."
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => openEditor(null)}
          >
            <CalendarPlus size={16} />
            Book appointment
          </button>
        }
      />

      {/* Week strip */}
      <div className="card p-3">
        <div className="mb-3 flex items-center justify-between px-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100"
              onClick={() => setDate(addDays(date, -1))}
              aria-label="Previous day"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100"
              onClick={() => setDate(addDays(date, 1))}
              aria-label="Next day"
            >
              <ChevronRight size={16} />
            </button>
            <span className="ml-2 text-sm font-semibold text-ink-800">
              {weekday(date)}, {formatDate(date)}
            </span>
          </div>
          <button
            type="button"
            className="btn-ghost !px-2 !py-1 text-xs"
            onClick={() => setDate(todayISO())}
          >
            Today
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {weekStrip.map((iso) => {
            const count = appointments.filter((a) => a.date === iso && a.status !== "cancelled").length;
            const active = iso === date;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setDate(iso)}
                className={`flex flex-col items-center rounded-xl px-1 py-2 transition ${
                  active ? "bg-brand-600 text-white shadow-sm" : "hover:bg-ink-100"
                }`}
              >
                <span className={`text-[10px] font-medium uppercase ${active ? "text-white/70" : "text-ink-400"}`}>
                  {parseISO(iso).toLocaleDateString("en-IN", { weekday: "short" })}
                </span>
                <span className={`text-sm font-semibold ${active ? "text-white" : "text-ink-800"}`}>
                  {iso.slice(8, 10)}
                </span>
                <span
                  className={`mt-1 h-1 w-1 rounded-full ${
                    count > 0 ? (active ? "bg-brand-200" : "bg-brand-500") : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Booked", value: dayCounts.total, tone: "text-ink-900" },
          { label: "Scheduled", value: dayCounts.scheduled, tone: "text-ink-700" },
          { label: "Completed", value: dayCounts.completed, tone: "text-sage-800" },
          { label: "Cancelled", value: dayCounts.cancelled, tone: "text-[#c2382f]" },
        ].map((s) => (
          <div key={s.label} className="card px-4 py-3">
            <p className="text-[11px] font-medium text-ink-500">{s.label}</p>
            <p className={`mt-0.5 font-display text-xl font-semibold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <SectionCard
        title={`Schedule — ${formatDate(date)}`}
        subtitle={`${dayAppointments.length} of ${dayCounts.total} shown`}
        bodyClassName=""
        action={
          <div className="flex items-center gap-2">
            <select
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              className="hidden rounded-lg border border-ink-200 bg-white px-2 py-1.5 text-xs text-ink-700 outline-none sm:block"
              aria-label="Filter by doctor"
            >
              <option value="">All doctors</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        }
      >
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-ink-100 px-4 py-2.5">
          {statusFilters.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatus(f.value)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                status === f.value
                  ? "bg-ink-900 text-white"
                  : "bg-ink-100 text-ink-600 hover:bg-ink-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {dayAppointments.length === 0 ? (
          <EmptyState
            icon={<CalendarDays size={22} />}
            title="No appointments here"
            description="Nothing matches this day and filters. Book a new slot or pick another date."
            action={
              <button type="button" className="btn-primary" onClick={() => openEditor(null)}>
                <CalendarPlus size={16} /> Book appointment
              </button>
            }
          />
        ) : (
          <ul className="divide-y divide-ink-100">
            {dayAppointments.map((a) => {
              const patient = patientById(a.patientId);
              const doctor = doctorById(a.doctorId);
              return (
                <li
                  key={a.id}
                  className={`group flex flex-col gap-2 px-4 py-3 transition hover:bg-ink-50/60 sm:flex-row sm:items-center sm:gap-3 ${
                    a.status === "cancelled" ? "opacity-65" : ""
                  }`}
                >
                  <div className="flex items-center gap-3 sm:w-28 sm:shrink-0">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-800">
                      <Clock size={13} className="text-ink-400" />
                      {formatTime(a.time)}
                    </span>
                  </div>
                  <Avatar name={patient?.name ?? "?"} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900">{patient?.name ?? "Deleted patient"}</p>
                    <p className="truncate text-xs text-ink-500">{a.reason}</p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-400">
                      {doctor?.name ?? "Doctor removed"} · {doctor?.room ?? ""}
                      {a.notes ? ` · ${a.notes}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 sm:ml-auto">
                    <StatusBadge status={a.status} />
                    {a.status !== "completed" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateAppointment({ ...a, status: "completed" });
                          toast("Marked as completed");
                        }}
                        className="rounded-lg p-1.5 text-ink-400 hover:bg-sage-100 hover:text-sage-800"
                        title="Mark completed"
                        aria-label="Mark completed"
                      >
                        <Check size={15} />
                      </button>
                    )}
                    {a.status !== "cancelled" && a.status !== "completed" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateAppointment({ ...a, status: "cancelled" });
                          toast("Appointment cancelled", "info");
                        }}
                        className="rounded-lg p-1.5 text-ink-400 hover:bg-brand-50 hover:text-brand-800"
                        title="Cancel appointment"
                        aria-label="Cancel appointment"
                      >
                        <X size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditor(a)}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                      title="Edit appointment"
                      aria-label="Edit appointment"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(a)}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-[#fdeaea] hover:text-[#c2382f]"
                      title="Delete appointment"
                      aria-label="Delete appointment"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <AppointmentEditor
        key={editing?.id ?? `new-${defaultPatient}`}
        open={editorOpen}
        onClose={closeEditor}
        appointment={editing}
        defaults={{ date, patientId: defaultPatient }}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete appointment?"
        message="This permanently removes the appointment from the schedule."
        onConfirm={() => {
          if (deleteTarget) {
            deleteAppointment(deleteTarget.id);
            toast("Appointment deleted");
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
      {patients.length === 0 && (
        <p className="text-center text-xs text-ink-500">
          Tip: <Link to="/patients?new=1" className="font-semibold text-brand-700 hover:underline">add a patient</Link>{" "}
          to start booking.
        </p>
      )}
    </div>
  );
}
