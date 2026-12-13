import { useMemo, useState } from "react";
import {
  CalendarDays,
  IndianRupee,
  Mail,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { Avatar, EmptyState, PageHeader, SectionCard } from "../components/ui";
import { Modal } from "../components/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import { useClinic } from "../store/clinic-store";
import type { Doctor } from "../lib/types";
import { WEEKDAYS, money } from "../lib/utils";

const emptyForm = {
  name: "",
  specialty: "",
  phone: "",
  email: "",
  fee: "600",
  room: "",
  days: ["Mon", "Tue", "Wed", "Thu", "Fri"] as string[],
  color: "#2559d0",
};

const colors = ["#2559d0", "#a8322a", "#8a7a2f", "#31837c", "#5b6b8a", "#5fb5ad", "#1c356e"];

function DoctorEditor({
  open,
  onClose,
  doctor,
}: {
  open: boolean;
  onClose: () => void;
  doctor: Doctor | null;
}) {
  const { addDoctor, updateDoctor } = useClinic();
  const toast = useToast();
  const [form, setForm] = useState(() =>
    doctor
      ? {
          name: doctor.name,
          specialty: doctor.specialty,
          phone: doctor.phone,
          email: doctor.email,
          fee: String(doctor.fee),
          room: doctor.room,
          days: doctor.days,
          color: doctor.color,
        }
      : emptyForm,
  );

  const toggleDay = (day: string) =>
    setForm((f) => ({
      ...f,
      days: f.days.includes(day) ? f.days.filter((d) => d !== day) : [...f.days, day],
    }));

  const submit = () => {
    if (!form.name.trim()) return toast("Doctor name is required", "error");
    if (!form.specialty.trim()) return toast("Specialty is required", "error");
    const payload = {
      name: form.name.trim(),
      specialty: form.specialty.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      fee: Number(form.fee) || 0,
      room: form.room.trim(),
      days: WEEKDAYS.filter((d) => form.days.includes(d)),
      color: form.color,
    };
    if (doctor) {
      updateDoctor({ ...doctor, ...payload });
      toast("Doctor updated");
    } else {
      addDoctor(payload);
      toast("Doctor added");
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={doctor ? "Edit doctor" : "Add doctor"}
      description="Specialties, consultation fee and availability."
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={submit}>
            {doctor ? "Save changes" : "Add doctor"}
          </button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="d-name">Full name *</label>
          <input
            id="d-name"
            className="field"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Dr. Ananya Sharma"
          />
        </div>
        <div>
          <label className="label" htmlFor="d-spec">Specialty *</label>
          <input
            id="d-spec"
            className="field"
            value={form.specialty}
            onChange={(e) => setForm((f) => ({ ...f, specialty: e.target.value }))}
            placeholder="Cardiologist"
          />
        </div>
        <div>
          <label className="label" htmlFor="d-room">Room</label>
          <input
            id="d-room"
            className="field"
            value={form.room}
            onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
            placeholder="Room 204"
          />
        </div>
        <div>
          <label className="label" htmlFor="d-phone">Phone</label>
          <input
            id="d-phone"
            className="field"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            placeholder="+91 98200 00000"
          />
        </div>
        <div>
          <label className="label" htmlFor="d-email">Email</label>
          <input
            id="d-email"
            type="email"
            className="field"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="doctor@clinic.in"
          />
        </div>
        <div>
          <label className="label" htmlFor="d-fee">Consultation fee (₹)</label>
          <input
            id="d-fee"
            type="number"
            min={0}
            className="field"
            value={form.fee}
            onChange={(e) => setForm((f) => ({ ...f, fee: e.target.value }))}
          />
        </div>
        <div>
          <span className="label">Profile colour</span>
          <div className="flex flex-wrap gap-2 pt-1">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm((f) => ({ ...f, color: c }))}
                className={`h-7 w-7 rounded-full transition ${form.color === c ? "ring-2 ring-ink-700 ring-offset-2 ring-offset-[#ffffff]" : ""}`}
                style={{ backgroundColor: c }}
                aria-label={`Colour ${c}`}
              />
            ))}
          </div>
        </div>
        <div className="sm:col-span-2">
          <span className="label">Available days</span>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => toggleDay(d)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  form.days.includes(d)
                    ? "bg-brand-600 text-white"
                    : "bg-ink-100 text-ink-600 hover:bg-ink-200"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function Doctors() {
  const { doctors, appointments, resetData, deleteDoctor } = useClinic();
  const toast = useToast();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Doctor | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  const counts = useMemo(() => {
    const map: Record<string, { today: number; total: number }> = {};
    for (const d of doctors) {
      const list = appointments.filter((a) => a.doctorId === d.id);
      map[d.id] = { today: list.filter((a) => a.date === today).length, total: list.length };
    }
    return map;
  }, [doctors, appointments, today]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Doctors"
        description="Manage your clinical team, fees and weekly availability."
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setEditing(null);
              setEditorOpen(true);
            }}
          >
            <Plus size={16} />
            Add doctor
          </button>
        }
      />

      {doctors.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={<Stethoscope size={22} />}
            title="No doctors added"
            description="Add the doctors who consult at your clinic to start scheduling appointments."
            action={
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setEditing(null);
                  setEditorOpen(true);
                }}
              >
                <Plus size={16} /> Add doctor
              </button>
            }
          />
        </SectionCard>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {doctors.map((d) => (
            <article key={d.id} className="card overflow-hidden">
              <div className="h-1.5 w-full" style={{ backgroundColor: d.color }} />
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={d.name} />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-ink-900">{d.name}</h3>
                    <p className="text-xs text-ink-500">{d.specialty}</p>
                    <p className="mt-0.5 text-[11px] text-ink-400">{d.room || "—"}</p>
                  </div>
                  <div className="flex gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(d);
                        setEditorOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                      aria-label={`Edit ${d.name}`}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(d)}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-[#fdeaea] hover:text-[#c2382f]"
                      aria-label={`Delete ${d.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-ink-50 px-2.5 py-2">
                    <p className="flex items-center gap-1 text-[10px] font-medium text-ink-400">
                      <IndianRupee size={10} /> Fee
                    </p>
                    <p className="font-semibold text-ink-800">{money(d.fee)}</p>
                  </div>
                  <div className="rounded-lg bg-ink-50 px-2.5 py-2">
                    <p className="flex items-center gap-1 text-[10px] font-medium text-ink-400">
                      <CalendarDays size={10} /> Today / total
                    </p>
                    <p className="font-semibold text-ink-800">
                      {counts[d.id]?.today ?? 0} / {counts[d.id]?.total ?? 0}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex gap-1">
                  {WEEKDAYS.map((day) => (
                    <span
                      key={day}
                      className={`flex-1 rounded-md py-1 text-center text-[10px] font-semibold ${
                        d.days.includes(day) ? "bg-brand-50 text-brand-800" : "bg-ink-50 text-ink-300"
                      }`}
                    >
                      {day[0]}
                    </span>
                  ))}
                </div>

                <div className="mt-3 space-y-1 border-t border-ink-100 pt-2.5 text-[11px] text-ink-500">
                  <a href={`tel:${d.phone}`} className="flex items-center gap-1.5 hover:text-brand-700">
                    <Phone size={12} /> {d.phone || "—"}
                  </a>
                  <a href={`mailto:${d.email}`} className="flex items-center gap-1.5 hover:text-brand-700">
                    <Mail size={12} /> <span className="truncate">{d.email || "—"}</span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <SectionCard title="Data" subtitle="This demo stores everything in your browser">
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-lg text-xs leading-relaxed text-ink-500">
            Resetting restores the sample clinic data (patients, doctors, appointments and invoices).
            Anything you added or edited in this browser will be replaced.
          </p>
          <button type="button" className="btn-secondary" onClick={() => setResetOpen(true)}>
            <RotateCcw size={15} />
            Reset demo data
          </button>
        </div>
      </SectionCard>

      <DoctorEditor
        key={editing?.id ?? "new"}
        open={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          setEditing(null);
        }}
        doctor={editing}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        title="Remove doctor?"
        message={`${deleteTarget?.name ?? "This doctor"} and all their appointments will be removed.`}
        onConfirm={() => {
          if (deleteTarget) {
            deleteDoctor(deleteTarget.id);
            toast("Doctor removed");
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
      <ConfirmDialog
        open={resetOpen}
        title="Reset all data?"
        message="All changes in this browser will be discarded and the original sample data restored."
        confirmLabel="Reset data"
        onConfirm={() => {
          resetData();
          toast("Demo data restored", "info");
        }}
        onClose={() => setResetOpen(false)}
      />
    </div>
  );
}
