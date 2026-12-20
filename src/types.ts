export type Language = 'en' | 'ar';

export type AppointmentStatus = 'confirmed' | 'in-clinic' | 'in-chair' | 'completed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';

export interface DaySchedule {
  dayIndex: number; // 0: Sunday, 1: Monday, ..., 6: Saturday
  dayEn: string;
  dayAr: string;
  hoursEn: string;
  hoursAr: string;
  slots: string[];
  isClosed?: boolean;
}

export interface Appointment {
  id: string;
  referenceCode: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  serviceId: string;
  serviceName: string;
  serviceNameAr: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "05:00 PM"
  preferredDay?: string; // e.g. "Saturday (5:00 PM - 10:00 PM)" or "Any day / Soonest"
  status: AppointmentStatus;
  notes?: string;
  preferredLanguage: Language;
  createdAt: string;
  isVip?: boolean;
  // Patient Financial & Cost Information
  totalCost?: number; // Total treatment cost in EGP
  paidAmount?: number; // Amount paid so far in EGP
  paymentStatus?: PaymentStatus;
}

export interface ServiceItem {
  id: string;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  description: string;
  descriptionAr: string;
  duration: string;
  durationAr: string;
  recovery: string;
  recoveryAr: string;
  guarantee: string;
  guaranteeAr: string;
  idealFor: string[];
  idealForAr: string[];
  iconName: string;
  priceNote: string;
  priceNoteAr: string;
}

export interface ClinicalCase {
  id: string;
  title: string;
  titleAr: string;
  category: 'veneers' | 'implants' | 'alignment' | 'reconstruction' | 'scaling' | 'prosthetics' | 'whitening' | 'restorative';
  categoryLabel: string;
  categoryLabelAr: string;
  summary: string;
  summaryAr: string;
  teethCount: string;
  duration: string;
  material: string;
  materialAr: string;
  beforeNotes: string;
  beforeNotesAr: string;
  afterNotes: string;
  afterNotesAr: string;
  doctorQuote: string;
  doctorQuoteAr: string;
  beforeImageUrl?: string;
  afterImageUrl?: string;
  fullCaseImageUrl?: string;
  mouthFocus?: {
    x: number;
    y: number;
  };
  beforeFocus?: {
    x: number;
    y: number;
    width?: number;
    height?: number;
    labelAr: string;
    labelEn: string;
  };
  afterFocus?: {
    x: number;
    y: number;
    width?: number;
    height?: number;
    labelAr: string;
    labelEn: string;
  };
  clinicalDiagnosis?: string;
  clinicalDiagnosisAr?: string;
  treatmentSteps?: string[];
  treatmentStepsAr?: string[];
  beforeVisual: {
    shade: string;
    condition: string;
    description: string;
  };
  afterVisual: {
    shade: string;
    condition: string;
    description: string;
  };
}

export interface PatientReview {
  id: string;
  patientName: string;
  patientNameAr: string;
  rating: number;
  source: 'facebook' | 'whatsapp';
  sourceLabelEn: string;
  sourceLabelAr: string;
  treatmentEn: string;
  treatmentAr: string;
  feedbackAr: string;
  feedbackEn: string;
  screenshotUrl: string;
}
