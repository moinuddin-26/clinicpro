import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { Avatar, EmptyState, PageHeader, SectionCard, StatusBadge } from "../components/ui";
import { Modal } from "../components/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import { useClinic } from "../store/clinic-store";
import type { Gender, Patient } from "../lib/types";
import { formatDate, formatTime, money } from "../lib/utils";
import { invoiceTotal } from "../lib/utils";

interface PatientForm {
  name: string;
  age: string;
  gender: Gender;
  phone: string;
  email: string;
  address: string;
  bloodGroup: string;
  allergies: string;
  notes: string;
}

const emptyForm: PatientForm = {
  name: "",
  age: "",
  gender: "Male",
  phone: "",
  email: "",
  address: "",
  bloodGroup: "O+",
  allergies: "",
  notes: "",
};

function PatientEditor({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
}) {
  const { addPatient, updatePatient } = useClinic();
  const toast = useToast();
  const [form, setForm] = useState<PatientForm>(() =>
    patient
      ? {
          name: patient.name,
          age: String(patient.age),
          gender: patient.gender,
          phone: patient.phone,
          email: patient.email,
          address: patient.address,
          bloodGroup: patient.bloodGroup,
          allergies: patient.allergies,
          notes: patient.notes,
        }
      : emptyForm,
  );

  const set = <K extends keyof PatientForm>(field: K, value: PatientForm[K]) =>
    setForm((f) => ({ ...f, [field]: value }));

  const submit = () => {
    if (!form.name.trim()) return toast("Patient name is required", "error");
    if (!form.phone.trim()) return toast("Phone number is required", "error");
    const payload = {
      name: form.name.trim(),
      age: Number(form.age) || 0,
      gender: form.gender,
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      bloodGroup: form.bloodGroup,
      allergies: form.allergies.trim() || "None",
      notes: form.notes.trim(),
    };
    if (patient) {
      updatePatient({ ...patient, ...payload });
      toast("Patient details updated");
    } else {
      addPatient(payload);
      toast("Patient registered");
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={patient ? "Edit patient" : "Register new patient"}
      description={patient ? patient.name : "Add basic details to create a patient record."}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={submit}>
            {patient ? "Save changes" : "Register patient"}
          </button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="p-name">Full name *</label>
          <input
            id="p-name"
            className="field"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="e.g. Aarav Patel"
          />
        </div>
        <div>
          <label className="label" htmlFor="p-age">Age</label>
          <input
            id="p-age"
            type="number"
            min={0}
            max={130}
            className="field"
            value={form.age}
            onChange={(e) => set("age", e.target.value)}
            placeholder="34"
          />
        </div>
        <div>
          <label className="label" htmlFor="p-gender">Gender</label>
          <select
            id="p-gender"
            className="field"
            value={form.gender}
            onChange={(e) => set("gender", e.target.value as Gender)}
          >
            <option>Male</option>
            <option>Female</option>
            <option>Other</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="p-phone">Phone *</label>
          <input
            id="p-phone"
            className="field"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
            placeholder="+91 90000 00000"
          />
        </div>
        <div>
          <label className="label" htmlFor="p-email">Email</label>
          <input
            id="p-email"
            type="email"
            className="field"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="name@email.com"
          />
        </div>
        <div>
          <label className="label" htmlFor="p-blood">Blood group</label>
          <select
            id="p-blood"
            className="field"
            value={form.bloodGroup}
            onChange={(e) => set("bloodGroup", e.target.value)}
          >
            {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="p-allergy">Allergies</label>
          <input
            id="p-allergy"
            className="field"
            value={form.allergies}
            onChange={(e) => set("allergies", e.target.value)}
            placeholder="e.g. Penicillin"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="p-address">Address</label>
          <input
            id="p-address"
            className="field"
            value={form.address}
            onChange={(e) => set("address", e.target.value)}
            placeholder="House, street, city"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="p-notes">Clinical notes</label>
          <textarea
            id="p-notes"
            className="field min-h-20 resize-y"
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Ongoing conditions, preferences, reminders…"
          />
        </div>
      </div>
    </Modal>
  );
}

function PatientDetail({ patient, onClose }: { patient: Patient; onClose: () => void }) {
  const { appointments, invoices, doctorById } = useClinic();
  const visits = appointments
    .filter((a) => a.patientId === patient.id)
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const bills = invoices
    .filter((i) => i.patientId === patient.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const outstanding = bills
    .filter((b) => b.status === "pending")
    .reduce((s, b) => s + invoiceTotal(b).total, 0);

  return (
    <Modal open onClose={onClose} size="lg" title="Patient record" description={`Registered ${formatDate(patient.registeredAt)}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar name={patient.name} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold text-ink-900">{patient.name}</h3>
          <p className="text-sm text-ink-500">
            {patient.age} yrs · {patient.gender} · Blood group {patient.bloodGroup}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
            <a href={`tel:${patient.phone}`} className="inline-flex items-center gap-1.5 hover:text-brand-700">
              <Phone size={13} /> {patient.phone}
            </a>
            {patient.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail size={13} /> {patient.email}
              </span>
            )}
            {patient.address && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={13} /> {patient.address}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        {[
          { label: "Visits", value: String(visits.length) },
          { label: "Invoices", value: String(bills.length) },
          { label: "Outstanding", value: money(outstanding) },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-ink-50 px-3 py-2.5 text-center">
            <p className="text-[11px] font-medium text-ink-500">{s.label}</p>
            <p className="mt-0.5 text-sm font-semibold text-ink-900">{s.value}</p>
          </div>
        ))}
      </div>

      {(patient.allergies || patient.notes) && (
        <div className="mt-4 space-y-2">
          {patient.allergies && patient.allergies !== "None" && (
            <p className="rounded-xl bg-[#fdeaea] px-3 py-2 text-xs text-[#a8322a]">
              <span className="font-semibold">Allergies:</span> {patient.allergies}
            </p>
          )}
          {patient.notes && (
            <p className="rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-900">
              <span className="font-semibold">Notes:</span> {patient.notes}
            </p>
          )}
        </div>
      )}

      <div className="mt-5">
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Visit history</h4>
        {visits.length === 0 ? (
          <p className="rounded-xl bg-ink-50 px-3 py-4 text-center text-xs text-ink-500">
            No appointments yet.
          </p>
        ) : (
          <ul className="divide-y divide-ink-100 rounded-xl border border-ink-100">
            {visits.slice(0, 6).map((v) => (
              <li key={v.id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="w-20 shrink-0 text-xs font-medium text-ink-600">{formatDate(v.date)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-ink-800">{v.reason}</p>
                  <p className="truncate text-[11px] text-ink-400">
                    {doctorById(v.doctorId)?.name} · {formatTime(v.time)}
                  </p>
                </div>
                <StatusBadge status={v.status} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5">
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Bills</h4>
        {bills.length === 0 ? (
          <p className="rounded-xl bg-ink-50 px-3 py-4 text-center text-xs text-ink-500">
            No invoices raised yet.
          </p>
        ) : (
          <ul className="divide-y divide-ink-100 rounded-xl border border-ink-100">
            {bills.slice(0, 5).map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="w-28 shrink-0 text-xs font-medium text-ink-600">{b.number}</span>
                <span className="flex-1 text-xs text-ink-500">{formatDate(b.date)}</span>
                <span className="text-xs font-semibold text-ink-800">{money(invoiceTotal(b).total)}</span>
                <StatusBadge status={b.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

export function Patients() {
  const { patients, deletePatient, appointments } = useClinic();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [editorOpen, setEditorOpen] = useState(params.get("new") === "1");
  const [editing, setEditing] = useState<Patient | null>(null);
  const [detail, setDetail] = useState<Patient | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? patients.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.phone.includes(q) ||
            p.email.toLowerCase().includes(q),
        )
      : patients;
    return [...list].sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
  }, [patients, query]);

  const closeEditor = () => {
    setEditorOpen(false);
    setEditing(null);
    if (params.has("new")) {
      params.delete("new");
      setParams(params, { replace: true });
    }
  };

  const openNew = () => {
    setEditing(null);
    setEditorOpen(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Patients"
        description={`${patients.length} registered patients · ${appointments.filter((a) => a.status === "scheduled").length} upcoming visits`}
        action={
          <button type="button" className="btn-primary" onClick={openNew}>
            <UserPlus size={16} />
            Add patient
          </button>
        }
      />

      <div className="card p-3">
        <div className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2">
          <Search size={16} className="text-ink-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, phone or email…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-ink-400"
            aria-label="Search patients"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs font-medium text-ink-400 hover:text-ink-700"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <SectionCard bodyClassName="">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title="No patients found"
            description={
              query
                ? "Try a different name or phone number."
                : "Register your first patient to start booking appointments."
            }
            action={
              !query ? (
                <button type="button" className="btn-primary" onClick={openNew}>
                  <Plus size={16} /> Register patient
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-ink-100 text-left text-[11px] uppercase tracking-wide text-ink-400">
                    <th className="px-5 py-3 font-semibold">Patient</th>
                    <th className="px-3 py-3 font-semibold">Contact</th>
                    <th className="px-3 py-3 font-semibold">Blood</th>
                    <th className="px-3 py-3 font-semibold">Registered</th>
                    <th className="px-3 py-3 font-semibold">Visits</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {filtered.map((p) => {
                    const visits = appointments.filter((a) => a.patientId === p.id).length;
                    return (
                      <tr key={p.id} className="transition hover:bg-ink-50/60">
                        <td className="px-5 py-3">
                          <button
                            type="button"
                            className="flex items-center gap-3 text-left"
                            onClick={() => setDetail(p)}
                          >
                            <Avatar name={p.name} size="sm" />
                            <span>
                              <span className="block font-medium text-ink-900 hover:text-brand-700">
                                {p.name}
                              </span>
                              <span className="block text-xs text-ink-400">
                                {p.age} yrs · {p.gender}
                              </span>
                            </span>
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-xs font-medium text-ink-700">{p.phone}</p>
                          <p className="text-[11px] text-ink-400">{p.email || "—"}</p>
                        </td>
                        <td className="px-3 py-3">
                          <span className="chip bg-ink-100 text-ink-600">{p.bloodGroup}</span>
                        </td>
                        <td className="px-3 py-3 text-xs text-ink-500">{formatDate(p.registeredAt)}</td>
                        <td className="px-3 py-3 text-xs text-ink-500">{visits}</td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-1">
                            <Link
                              to={`/appointments?new=1&patient=${p.id}`}
                              className="rounded-lg p-1.5 text-ink-400 hover:bg-brand-50 hover:text-brand-700"
                              title="Book appointment"
                            >
                              <CalendarDays size={16} />
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(p);
                                setEditorOpen(true);
                              }}
                              className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                              title="Edit patient"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              className="rounded-lg p-1.5 text-ink-400 hover:bg-[#fdeaea] hover:text-[#c2382f]"
                              title="Delete patient"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <ul className="divide-y divide-ink-100 lg:hidden">
              {filtered.map((p) => (
                <li key={p.id}>
                  <div className="flex items-center gap-3 px-4 py-3">
                    <button type="button" onClick={() => setDetail(p)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <Avatar name={p.name} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-ink-900">{p.name}</span>
                        <span className="block truncate text-xs text-ink-500">
                          {p.age} yrs · {p.phone}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(p);
                        setEditorOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100"
                      aria-label={`Edit ${p.name}`}
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </SectionCard>

      <PatientEditor
        key={editing?.id ?? "new"}
        open={editorOpen}
        onClose={closeEditor}
        patient={editing}
      />
      {detail && <PatientDetail patient={detail} onClose={() => setDetail(null)} />}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete patient?"
        message={`This removes ${deleteTarget?.name ?? "this patient"} along with their appointments and invoices. This cannot be undone.`}
        onConfirm={() => {
          if (deleteTarget) {
            deletePatient(deleteTarget.id);
            toast("Patient deleted");
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
