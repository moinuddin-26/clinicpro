import type { Appointment, ClinicData, Doctor, Invoice, Patient } from "./types";
import { addDays, todayISO, toISODate } from "./utils";

const today = todayISO();

const doctors: Doctor[] = [
  {
    id: "doc_1",
    name: "Dr. Ananya Sharma",
    specialty: "General Physician",
    phone: "+91 98200 11223",
    email: "ananya@clinicpro.in",
    fee: 600,
    room: "Room 101",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    color: "#2559d0",
  },
  {
    id: "doc_2",
    name: "Dr. Rohan Mehta",
    specialty: "Cardiologist",
    phone: "+91 98200 44556",
    email: "rohan@clinicpro.in",
    fee: 1200,
    room: "Room 204",
    days: ["Mon", "Wed", "Fri", "Sat"],
    color: "#a8322a",
  },
  {
    id: "doc_3",
    name: "Dr. Priya Nair",
    specialty: "Dermatologist",
    phone: "+91 98200 77889",
    email: "priya@clinicpro.in",
    fee: 900,
    room: "Room 108",
    days: ["Tue", "Thu", "Sat"],
    color: "#8a7a2f",
  },
  {
    id: "doc_4",
    name: "Dr. Vikram Desai",
    specialty: "Orthopedic Surgeon",
    phone: "+91 98200 99001",
    email: "vikram@clinicpro.in",
    fee: 1000,
    room: "Room 302",
    days: ["Mon", "Tue", "Thu", "Fri"],
    color: "#31837c",
  },
  {
    id: "doc_5",
    name: "Dr. Sneha Kulkarni",
    specialty: "Pediatrician",
    phone: "+91 98200 22334",
    email: "sneha@clinicpro.in",
    fee: 750,
    room: "Room 105",
    days: ["Mon", "Wed", "Thu", "Sat"],
    color: "#5b6b8a",
  },
];

const patientSeed: Array<[string, number, Patient["gender"], string, string, string, string, string]> = [
  ["Aarav Patel", 34, "Male", "+91 90011 20301", "aarav.patel@gmail.com", "B-204, Shanti Residency, Ahmedabad", "B+", "Penicillin"],
  ["Meera Iyer", 28, "Female", "+91 90011 20302", "meera.iyer@gmail.com", "12 Rose Villa, Bengaluru", "O+", "None"],
  ["Kabir Singh", 45, "Male", "+91 90011 20303", "kabir.singh@outlook.com", "45 Sector 21, Chandigarh", "A+", "Dust, pollen"],
  ["Sara Khan", 61, "Female", "+91 90011 20304", "sara.khan@gmail.com", "7-B Marine Drive, Mumbai", "AB+", "Sulfa drugs"],
  ["Rahul Verma", 19, "Male", "+91 90011 20305", "rahul.verma@gmail.com", "88 Gandhi Nagar, Jaipur", "B-", "None"],
  ["Ananya Bose", 37, "Female", "+91 90011 20306", "ananya.bose@gmail.com", "23 Lake Road, Kolkata", "O-", "Latex"],
  ["Dev Malhotra", 52, "Male", "+91 90011 20307", "dev.malhotra@gmail.com", "5 Green Park, New Delhi", "A-", "Aspirin"],
  ["Ishita Rao", 8, "Female", "+91 90011 20308", "parent.rao@gmail.com", "19 Temple Street, Hyderabad", "B+", "None"],
  ["Farhan Qureshi", 41, "Male", "+91 90011 20309", "farhan.q@gmail.com", "67 Park Lane, Pune", "O+", "None"],
  ["Lakshmi Menon", 65, "Female", "+91 90011 20310", "lakshmi.menon@gmail.com", "31 Coconut Grove, Kochi", "A+", "Iodine"],
  ["Aditya Joshi", 24, "Male", "+91 90011 20311", "aditya.joshi@gmail.com", "9 Model Colony, Nagpur", "AB-", "None"],
  ["Riya Kapoor", 31, "Female", "+91 90011 20312", "riya.kapoor@gmail.com", "14 Hill View, Shimla", "B+", "Peanuts"],
];

const patients: Patient[] = patientSeed.map((p, i) => ({
  id: `pat_${i + 1}`,
  name: p[0],
  age: p[1],
  gender: p[2],
  phone: p[3],
  email: p[4],
  address: p[5],
  bloodGroup: p[6],
  allergies: p[7],
  notes: i % 4 === 0 ? "Prefers morning appointments." : "",
  registeredAt: addDays(today, -(90 - i * 6)),
}));

const appointmentSeed: Array<[number, string, string, string, Appointment["status"], string]> = [
  [0, "09:00", "doc_1", "Fever and body ache for 3 days", "completed", "Viral fever, prescribed paracetamol"],
  [2, "10:30", "doc_4", "Lower back pain after lifting weights", "scheduled", ""],
  [1, "11:00", "doc_3", "Recurring skin rash on arms", "scheduled", ""],
  [4, "12:00", "doc_2", "Follow-up for blood pressure", "scheduled", ""],
  [3, "14:30", "doc_1", "Routine check-up and blood work", "scheduled", ""],
  [7, "15:00", "doc_5", "Child vaccination — booster dose", "scheduled", ""],
  [5, "16:00", "doc_3", "Acne treatment consultation", "completed", "Started topical retinoid"],
  [6, "17:00", "doc_2", "Chest tightness on exertion", "scheduled", "ECG advised"],
  [8, "09:30", "doc_1", "Annual health check package", "scheduled", ""],
  [9, "10:00", "doc_4", "Knee joint pain, difficulty walking", "cancelled", "Patient rescheduled"],
  [10, "11:30", "doc_5", "Persistent cough in child", "scheduled", ""],
  [11, "12:30", "doc_3", "Hair fall treatment review", "scheduled", ""],
];

const appointments: Appointment[] = [];
appointmentSeed.forEach(([pi, time, doctorId, reason, status, notes], i) => {
  appointments.push({
    id: `apt_${i + 1}`,
    patientId: patients[pi].id,
    doctorId,
    date: today,
    time,
    reason,
    status,
    notes,
  });
});

// Spread a few appointments across nearby days for a fuller calendar
const extra: Array<[number, string, string, number, string]> = [
  [1, "doc_2", "10:00", 1, "Post-surgery review"],
  [3, "doc_1", "15:30", 1, "Diabetes medication review"],
  [6, "doc_3", "11:00", 2, "Allergy patch test"],
  [8, "doc_4", "09:00", 2, "Physiotherapy assessment"],
  [5, "doc_5", "10:30", 3, "Growth chart follow-up"],
  [11, "doc_1", "12:00", 3, "Migraine consultation"],
  [2, "doc_2", "14:00", -1, "BP follow-up"],
  [7, "doc_1", "09:30", -1, "Stomach infection"],
  [4, "doc_4", "16:30", -2, "Shoulder stiffness"],
  [0, "doc_3", "11:30", -3, "Eczema review"],
];
extra.forEach(([pi, doctorId, time, offset, reason], i) => {
  appointments.push({
    id: `apt_x${i + 1}`,
    patientId: patients[pi].id,
    doctorId,
    date: addDays(today, offset),
    time,
    reason,
    status: offset < 0 ? "completed" : "scheduled",
    notes: "",
  });
});

const invoiceSeed: Array<[number, number, number, Invoice["status"], Invoice["method"], number]> = [
  [0, 0, -18, "paid", "Card", 0],
  [1, 2, -14, "paid", "UPI", 0],
  [2, 3, -10, "paid", "Cash", 0],
  [3, 1, -9, "paid", "Insurance", 0],
  [4, 1, -7, "pending", "", 0],
  [5, 2, -5, "paid", "UPI", 0],
  [6, 3, -3, "paid", "Card", 0],
  [7, 4, -2, "pending", "", 0],
  [8, 0, -1, "paid", "UPI", 0],
  [9, 1, -1, "paid", "Cash", 0],
];

const invoices: Invoice[] = invoiceSeed.map(([pi, di, offset, status, method], idx) => {
  const doctor = doctors[di];
  const consultation = doctor.fee;
  const extras = idx % 3 === 0 ? [{ description: "Complete Blood Count", qty: 1, unitPrice: 450 }] : [];
  const medicines = idx % 2 === 0 ? [{ description: "Medicines & consumables", qty: 1, unitPrice: 320 }] : [];
  return {
    id: `inv_${idx + 1}`,
    number: `INV-2026-${String(1001 + idx)}`,
    patientId: patients[pi].id,
    doctorId: doctor.id,
    date: addDays(today, offset),
    items: [{ description: `Consultation — ${doctor.specialty}`, qty: 1, unitPrice: consultation }, ...extras, ...medicines],
    taxPercent: 5,
    status,
    method,
    notes: "",
  };
});

// A few extra invoices this month for the revenue chart
for (let i = 0; i < 6; i++) {
  const day = new Date();
  day.setDate(day.getDate() - (6 + i * 3));
  invoices.push({
    id: `inv_extra_${i}`,
    number: `INV-2026-${2001 + i}`,
    patientId: patients[(i + 3) % patients.length].id,
    doctorId: doctors[i % doctors.length].id,
    date: toISODate(day),
    items: [
      { description: "Consultation — General Physician", qty: 1, unitPrice: 600 },
      { description: "Dressing & bandage", qty: 1, unitPrice: 250 },
    ],
    taxPercent: 5,
    status: i === 3 ? "pending" : "paid",
    method: i === 3 ? "" : "UPI",
    notes: "",
  });
}

export const seedData: ClinicData = { patients, doctors, appointments, invoices };
