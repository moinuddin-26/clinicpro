export type Gender = "Male" | "Female" | "Other";

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  phone: string;
  email: string;
  address: string;
  bloodGroup: string;
  allergies: string;
  notes: string;
  registeredAt: string; // ISO date
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  phone: string;
  email: string;
  fee: number;
  room: string;
  days: string[];
  color: string;
}

export type AppointmentStatus = "scheduled" | "completed" | "cancelled";

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  reason: string;
  status: AppointmentStatus;
  notes: string;
}

export interface InvoiceItem {
  description: string;
  qty: number;
  unitPrice: number;
}

export type InvoiceStatus = "paid" | "pending";

export interface Invoice {
  id: string;
  number: string;
  patientId: string;
  doctorId: string;
  date: string; // YYYY-MM-DD
  items: InvoiceItem[];
  taxPercent: number;
  status: InvoiceStatus;
  method: "Cash" | "Card" | "UPI" | "Insurance" | "";
  notes: string;
}

export interface ClinicData {
  patients: Patient[];
  doctors: Doctor[];
  appointments: Appointment[];
  invoices: Invoice[];
}
