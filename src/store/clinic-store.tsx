import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { seedData } from "../lib/seed";
import type {
  Appointment,
  ClinicData,
  Doctor,
  Invoice,
  Patient,
} from "../lib/types";

const STORAGE_KEY = "clinicpro-v1";

interface ClinicStore extends ClinicData {
  addPatient: (p: Omit<Patient, "id" | "registeredAt">) => Patient;
  updatePatient: (p: Patient) => void;
  deletePatient: (id: string) => void;
  addDoctor: (d: Omit<Doctor, "id">) => Doctor;
  updateDoctor: (d: Doctor) => void;
  deleteDoctor: (id: string) => void;
  addAppointment: (a: Omit<Appointment, "id">) => Appointment;
  updateAppointment: (a: Appointment) => void;
  deleteAppointment: (id: string) => void;
  addInvoice: (i: Omit<Invoice, "id" | "number">) => Invoice;
  updateInvoice: (i: Invoice) => void;
  deleteInvoice: (id: string) => void;
  resetData: () => void;
  patientById: (id: string) => Patient | undefined;
  doctorById: (id: string) => Doctor | undefined;
}

const ClinicContext = createContext<ClinicStore | null>(null);

function load(): ClinicData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(seedData);
    const parsed = JSON.parse(raw) as Partial<ClinicData>;
    if (!parsed.patients || !parsed.doctors || !parsed.appointments || !parsed.invoices) {
      return structuredClone(seedData);
    }
    return parsed as ClinicData;
  } catch {
    return structuredClone(seedData);
  }
}

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function nextInvoiceNumber(invoices: Invoice[]): string {
  const numbers = invoices
    .map((i) => Number(i.number.split("-").pop()))
    .filter((n) => Number.isFinite(n));
  const max = numbers.length ? Math.max(...numbers) : 1000;
  return `INV-${new Date().getFullYear()}-${max + 1}`;
}

export function ClinicProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ClinicData>(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const store = useMemo<ClinicStore>(() => {
    return {
      ...data,
      addPatient: (p) => {
        const patient: Patient = {
          ...p,
          id: makeId("pat"),
          registeredAt: new Date().toISOString().slice(0, 10),
        };
        setData((d) => ({ ...d, patients: [patient, ...d.patients] }));
        return patient;
      },
      updatePatient: (patient) =>
        setData((d) => ({
          ...d,
          patients: d.patients.map((p) => (p.id === patient.id ? patient : p)),
        })),
      deletePatient: (id) =>
        setData((d) => ({
          ...d,
          patients: d.patients.filter((p) => p.id !== id),
          appointments: d.appointments.filter((a) => a.patientId !== id),
          invoices: d.invoices.filter((i) => i.patientId !== id),
        })),
      addDoctor: (d0) => {
        const doctor: Doctor = { ...d0, id: makeId("doc") };
        setData((d) => ({ ...d, doctors: [...d.doctors, doctor] }));
        return doctor;
      },
      updateDoctor: (doctor) =>
        setData((d) => ({
          ...d,
          doctors: d.doctors.map((x) => (x.id === doctor.id ? doctor : x)),
        })),
      deleteDoctor: (id) =>
        setData((d) => ({
          ...d,
          doctors: d.doctors.filter((x) => x.id !== id),
          appointments: d.appointments.filter((a) => a.doctorId !== id),
        })),
      addAppointment: (a) => {
        const appointment: Appointment = { ...a, id: makeId("apt") };
        setData((d) => ({ ...d, appointments: [...d.appointments, appointment] }));
        return appointment;
      },
      updateAppointment: (appointment) =>
        setData((d) => ({
          ...d,
          appointments: d.appointments.map((a) =>
            a.id === appointment.id ? appointment : a,
          ),
        })),
      deleteAppointment: (id) =>
        setData((d) => ({
          ...d,
          appointments: d.appointments.filter((a) => a.id !== id),
        })),
      addInvoice: (i) => {
        const invoice: Invoice = {
          ...i,
          id: makeId("inv"),
          number: nextInvoiceNumber(data.invoices),
        };
        setData((d) => ({ ...d, invoices: [invoice, ...d.invoices] }));
        return invoice;
      },
      updateInvoice: (invoice) =>
        setData((d) => ({
          ...d,
          invoices: d.invoices.map((x) => (x.id === invoice.id ? invoice : x)),
        })),
      deleteInvoice: (id) =>
        setData((d) => ({ ...d, invoices: d.invoices.filter((i) => i.id !== id) })),
      resetData: () => setData(structuredClone(seedData)),
      patientById: (id) => data.patients.find((p) => p.id === id),
      doctorById: (id) => data.doctors.find((d) => d.id === id),
    };
  }, [data]);

  return <ClinicContext.Provider value={store}>{children}</ClinicContext.Provider>;
}

export function useClinic(): ClinicStore {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error("useClinic must be used inside ClinicProvider");
  return ctx;
}
