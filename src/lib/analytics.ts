import raw from "../data/analytics.json";

export interface Kpis {
  totalAppointments: number;
  attended: number;
  noShows: number;
  noShowRate: number;
  attendanceRate: number;
  avgLeadDays: number;
  revenueCollected: number;
  revenueLost: number;
  avgVisitValue: number;
  uniquePatients: number;
  uniqueDoctors: number;
  periodStart: string;
  periodEnd: string;
  generatedAt: string;
}

export interface MonthRow {
  month: string;
  label: string;
  appointments: number;
  attended: number;
  noShows: number;
  noShowRate: number;
  revenue: number;
}

export interface WeekdayRow {
  day: string;
  appointments: number;
  noShowRate: number;
  revenue: number;
}

export interface HourRow {
  hour: number;
  label: string;
  appointments: number;
  noShowRate: number;
}

export interface DoctorRow {
  doctor: string;
  specialty: string;
  appointments: number;
  noShowRate: number;
  revenue: number;
  avgFee: number;
}

export interface ReasonRow {
  reason: string;
  appointments: number;
  noShowRate: number;
  revenue: number;
}

export interface NameRate {
  bucket?: string;
  noShowRate: number;
  appointments: number;
}

export interface NoShowModel {
  accuracy: number;
  rocAuc: number;
  precision: number;
  recall: number;
  f1: number;
  trainRows: number;
  testRows: number;
  confusionMatrix: {
    trueNegative: number;
    falsePositive: number;
    falseNegative: number;
    truePositive: number;
  };
  features: { name: string; importance: number }[];
}

export interface RevenueModel {
  mae: number;
  mape: number;
  r2: number;
  slopePerMonth: number;
  forecast: { month: string; label: string; revenue: number }[];
  nextMonthRevenue: number;
  features: string[];
}

export interface Insight {
  tone: "warn" | "action" | "good" | "info";
  title: string;
  body: string;
}

export interface AnalyticsData {
  kpis: Kpis;
  monthly: MonthRow[];
  weekday: WeekdayRow[];
  hourly: HourRow[];
  doctors: DoctorRow[];
  reasons: ReasonRow[];
  drivers: {
    byLeadTime: { bucket: string; noShowRate: number; appointments: number }[];
    byReminder: { reminder: string; noShowRate: number; appointments: number }[];
    byPriorNoShows: { prior: string; noShowRate: number; appointments: number }[];
  };
  noShowModel: NoShowModel;
  revenueModel: RevenueModel;
  revenueSeries: { month: string; label: string; revenue: number; trend: number }[];
  insights: Insight[];
  charts: { title: string; file: string }[];
}

export const analytics = raw as unknown as AnalyticsData;
