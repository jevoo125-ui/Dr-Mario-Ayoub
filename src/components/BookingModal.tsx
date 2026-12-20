import React, { useState, useEffect } from 'react';
import { CLINICAL_SERVICES, CLINIC_INFO } from '../data/clinicData';
import { Language, Appointment } from '../types';
import { saveAppointmentToFirestore } from '../lib/firebaseDb';
import {
  X,
  Calendar as CalendarIcon,
  Clock,
  User,
  Phone,
  Mail,
  CheckCircle2,
  Sparkles,
  MessageSquare,
  ArrowRight,
  ShieldCheck,
  CalendarDays,
  AlertCircle,
  Check,
  Loader2,
} from 'lucide-react';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  preSelectedServiceId?: string;
  initialNotes?: string;
  onBookingConfirmed: (appointment: Appointment) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  onClose,
  lang,
  preSelectedServiceId,
  initialNotes = '',
  onBookingConfirmed,
}) => {
  const isAr = lang === 'ar';

  // Step 1: Patient Name, Phone & Service (STRICTLY REQUIRED)
  // Step 2: Choose One Day (Optional single-day choice / time)
  // Step 3: Success & automatic sync to team schedule
  const [step, setStep] = useState(1);

  // Patient Info - strictly mandatory
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [formErrors, setFormErrors] = useState<{ name?: string; phone?: string }>({});

  // Service Selection
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    preSelectedServiceId || CLINICAL_SERVICES[0].id
  );

  // Day Selection: Patient can simply choose ONE DAY or "Any day / Soonest"
  const [selectedDayKey, setSelectedDayKey] = useState<string>('any'); // 'any' | 'Saturday' | 'Sunday' | ...
  const [selectedSpecificDate, setSelectedSpecificDate] = useState<string>(''); // optional
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('Any time during clinic hours');
  const [notes, setNotes] = useState(initialNotes);

  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [serverWhatsAppReady, setServerWhatsAppReady] = useState(false);
  const [whatsAppSentAuto, setWhatsAppSentAuto] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSubmitError(null);
      fetch('/api/bookings/whatsapp-status')
        .then((r) => r.json())
        .then((d) => setServerWhatsAppReady(Boolean(d?.configured)))
        .catch(() => setServerWhatsAppReady(false));
    }
  }, [isOpen]);

  useEffect(() => {
    if (preSelectedServiceId) {
      setSelectedServiceId(preSelectedServiceId);
    }
  }, [preSelectedServiceId]);

  useEffect(() => {
    if (initialNotes) {
      setNotes(initialNotes);
    }
  }, [initialNotes]);

  if (!isOpen) return null;

  const selectedService =
    CLINICAL_SERVICES.find((s) => s.id === selectedServiceId) || CLINICAL_SERVICES[0];

  // Validate Name and Phone - User instructed: "don’t continue the booking without Phone Number and Name it must"
  const validateStep1 = () => {
    const errors: { name?: string; phone?: string } = {};

    const cleanName = patientName.trim();
    if (!cleanName || cleanName.length < 2) {
      errors.name = isAr
        ? 'يرجى كتابة اسم المريض (مطلوب للمتابعة)'
        : 'Please enter patient full name (Required to continue)';
    }

    const cleanPhone = patientPhone.trim().replace(/\s+/g, '');
    if (!cleanPhone || cleanPhone.length < 8) {
      errors.phone = isAr
        ? 'يرجى إدخال رقم هاتف صحيح للتواصل (مطلوب للمتابعة)'
        : 'Please enter a valid phone number (Required to continue)';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProceedToStep2 = () => {
    if (!validateStep1()) return;
    setStep(2);
  };

  const afternoonHalfHourSlots = [
    '02:00 PM',
    '02:30 PM',
    '03:00 PM',
    '03:30 PM',
    '04:00 PM',
    '04:30 PM',
    '05:00 PM',
    '05:30 PM',
    '06:00 PM',
    '06:30 PM',
    '07:00 PM',
    '07:30 PM',
  ];

  const eveningHalfHourSlots = [
    '05:00 PM',
    '05:30 PM',
    '06:00 PM',
    '06:30 PM',
    '07:00 PM',
    '07:30 PM',
    '08:00 PM',
    '08:30 PM',
    '09:00 PM',
    '09:30 PM',
  ];

  const dayOptions = [
    {
      key: 'any',
      labelEn: 'Any Day / Soonest Available',
      labelAr: 'أي يوم متاح (أقرب موعد ممكن)',
      timingEn: 'Team will match first chair vacancy',
      timingAr: 'سيقوم الفريق بحجز أقرب موعد متاح في الجدول',
      badgeEn: 'Recommended',
      badgeAr: 'مفضل وسريع',
    },
    {
      key: 'Saturday',
      labelEn: 'Saturday',
      labelAr: 'السبت',
      timingEn: '5:00 PM – 10:00 PM',
      timingAr: 'من 5 م لـ 10 مساءً',
      dayIndex: 6,
      slots: eveningHalfHourSlots,
    },
    {
      key: 'Sunday',
      labelEn: 'Sunday',
      labelAr: 'الأحد',
      timingEn: '2:00 PM – 8:00 PM',
      timingAr: 'من 2 م لـ 8 مساءً',
      dayIndex: 0,
      slots: afternoonHalfHourSlots,
    },
    {
      key: 'Monday',
      labelEn: 'Monday',
      labelAr: 'الإثنين',
      timingEn: '5:00 PM – 10:00 PM',
      timingAr: 'من 5 م لـ 10 مساءً',
      dayIndex: 1,
      slots: eveningHalfHourSlots,
    },
    {
      key: 'Tuesday',
      labelEn: 'Tuesday',
      labelAr: 'الثلاثاء',
      timingEn: '5:00 PM – 10:00 PM',
      timingAr: 'من 5 م لـ 10 مساءً',
      dayIndex: 2,
      slots: eveningHalfHourSlots,
    },
    {
      key: 'Wednesday',
      labelEn: 'Wednesday',
      labelAr: 'الأربعاء',
      timingEn: '2:00 PM – 8:00 PM',
      timingAr: 'من 2 م لـ 8 مساءً',
      dayIndex: 3,
      slots: afternoonHalfHourSlots,
    },
    {
      key: 'Thursday',
      labelEn: 'Thursday',
      labelAr: 'الخميس',
      timingEn: '2:00 PM – 8:00 PM',
      timingAr: 'من 2 م لـ 8 مساءً',
      dayIndex: 4,
      slots: afternoonHalfHourSlots,
    },
  ];

  const activeDayOption = dayOptions.find((d) => d.key === selectedDayKey) || dayOptions[0];

  const buildWhatsAppUrl = (apt: Appointment) => {
    const text = isAr
      ? `مرحباً عيادة دكتور ماريو أيوب، حجز موعد جديد تلقائي:\nكود الحجز: ${apt.referenceCode}\nالاسم: ${apt.patientName}\nالهاتف: ${apt.patientPhone}\nالعلاج المطلوب: ${apt.serviceNameAr}\nالتاريخ: ${apt.date}\nاليوم المفضل: ${apt.preferredDay || 'أي يوم متاح'}\nالموعد: ${apt.timeSlot}`
      : `Hello Dr. Mario Ayoub Clinic, new booking confirmation:\nRef: ${apt.referenceCode}\nPatient: ${apt.patientName}\nPhone: ${apt.patientPhone}\nTreatment: ${apt.serviceName}\nDate: ${apt.date}\nPreferred Day: ${apt.preferredDay || 'Soonest'}\nTime: ${apt.timeSlot}`;
    return `https://wa.me/201118628855?text=${encodeURIComponent(text)}`;
  };

  const resolveBookingDate = (): string => {
    if (selectedSpecificDate) return selectedSpecificDate;

    const now = new Date();
    const targetDayIndex = activeDayOption.dayIndex;

    if (typeof targetDayIndex === 'number') {
      for (let offset = 0; offset < 7; offset++) {
        const candidate = new Date(now);
        candidate.setDate(now.getDate() + offset);
        if (candidate.getDay() === targetDayIndex) {
          const y = candidate.getFullYear();
          const m = String(candidate.getMonth() + 1).padStart(2, '0');
          const d = String(candidate.getDate()).padStart(2, '0');
          return `${y}-${m}-${d}`;
        }
      }
    }

    // If 'Any Day', pick today/tomorrow avoiding Friday (dayIndex 5)
    for (let offset = 0; offset <= 3; offset++) {
      const candidate = new Date(now);
      candidate.setDate(now.getDate() + offset);
      if (candidate.getDay() !== 5) {
        const y = candidate.getFullYear();
        const m = String(candidate.getMonth() + 1).padStart(2, '0');
        const d = String(candidate.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
    }

    const fallback = new Date(now.getTime() + 86400000);
    return fallback.toISOString().split('T')[0];
  };

  const resolveBookingTimeSlot = (dateStr: string): string => {
    if (
      selectedTimeSlot &&
      selectedTimeSlot !== 'Any time during clinic hours' &&
      selectedTimeSlot !== 'During clinic hours'
    ) {
      return selectedTimeSlot;
    }
    const dayIdx = new Date(`${dateStr}T12:00:00`).getDay();
    const isAfternoon = dayIdx === 0 || dayIdx === 3 || dayIdx === 4;
    return isAfternoon ? '02:00 PM' : '05:00 PM';
  };

  const handleFinalSubmit = async () => {
    // Re-verify Name & Phone must exist
    if (!patientName.trim() || !patientPhone.trim()) {
      setStep(1);
      validateStep1();
      return;
    }

    setSubmitError(null);
    setIsSaving(true);

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const bookingDate = resolveBookingDate();
    const concreteSlot = resolveBookingTimeSlot(bookingDate);

    const dayText =
      selectedDayKey === 'any'
        ? isAr
          ? 'أي يوم متاح (أقرب موعد)'
          : 'Any Day / Soonest Available'
        : isAr
        ? `${activeDayOption.labelAr} (${activeDayOption.timingAr})`
        : `${activeDayOption.labelEn} (${activeDayOption.timingEn})`;

    const newAppointment: Appointment = {
      id: `apt-${Date.now()}-${randomSuffix}`,
      referenceCode: `MA-${randomSuffix}`,
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      patientEmail: patientEmail.trim() || undefined,
      serviceId: selectedService.id,
      serviceName: selectedService.title,
      serviceNameAr: selectedService.titleAr,
      date: bookingDate,
      timeSlot: concreteSlot,
      preferredDay: dayText,
      status: 'confirmed',
      notes: notes.trim()
        ? `[Preferred: ${dayText}] ${notes.trim()}`
        : `[Preferred: ${dayText}]`,
      preferredLanguage: lang,
      createdAt: new Date().toISOString(),
      isVip: true,
      totalCost: 1500,
      paidAmount: 0,
      paymentStatus: 'unpaid',
    };

    const waUrl = buildWhatsAppUrl(newAppointment);

    // If server WhatsApp automation isn't configured, trigger WhatsApp launch synchronously in the click gesture
    if (!serverWhatsAppReady) {
      const waLink = document.createElement('a');
      waLink.href = waUrl;
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      document.body.appendChild(waLink);
      waLink.click();
      document.body.removeChild(waLink);
      setWhatsAppSentAuto(true);
    }

    try {
      await saveAppointmentToFirestore(newAppointment);

      if (serverWhatsAppReady) {
        try {
          const resp = await fetch('/api/bookings/notify-whatsapp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ appointment: newAppointment }),
          });
          const result = await resp.json();
          setWhatsAppSentAuto(Boolean(result?.sent));
        } catch {
          setWhatsAppSentAuto(false);
        }
      }

      setConfirmedAppointment(newAppointment);
      onBookingConfirmed(newAppointment);
      setStep(3);
    } catch {
      setSubmitError(
        isAr
          ? 'حدث خطأ أثناء حفظ الحجز في جدول العيادة. يرجى المحاولة مرة أخرى.'
          : 'Could not save booking to clinic schedule. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const getWhatsAppMessageUrl = () => {
    if (!confirmedAppointment) return CLINIC_INFO.whatsappDirect;
    return buildWhatsAppUrl(confirmedAppointment);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-[#1a2d20] border border-[#d4af37]/45 rounded-2xl sm:rounded-3xl p-5 sm:p-7 md:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.65)] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Gold Glow */}
        <div
          className="absolute -top-20 -right-20 w-60 h-60 bg-[#d4af37]/15 rounded-full blur-[90px] pointer-events-none"
          aria-hidden="true"
        />

        {/* Modal Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-full bg-[#142319] hover:bg-[#203828] text-[#dce8df] hover:text-[#fae8b4] transition-colors"
          aria-label="Close booking modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="mb-5 sm:mb-6">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#d4af37] font-semibold mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'حجز موعد كشف فوري بالعيادة' : 'RESERVE PATIENT APPOINTMENT'}</span>
          </div>

          <h2 className="font-serif text-xl sm:text-2xl md:text-3xl text-[#f4f8f5]">
            {step === 3
              ? isAr
                ? 'تم تسجيل حجزك في جدول العيادة'
                : 'Appointment Booked on Schedule'
              : step === 2
              ? isAr
                ? 'اختر اليوم المفضل للموعد'
                : 'Choose Preferred Day'
              : isAr
              ? 'بيانات المريض والعلاج المطلوب'
              : 'Patient Information & Service'}
          </h2>

          <p className="text-xs text-[#d5e3d8] mt-1">
            {isAr
              ? 'يتم تسجيل حجزك تلقائياً في جدول العيادة لدى د. ماريو وفريق العمل لمراجعة المواعيد والتأكيد'
              : 'Automatically booked on clinic schedule for Dr. Mario & team review'}
          </p>

          {/* Stepper Progress */}
          {step < 3 && (
            <div className="flex items-center gap-2 mt-3.5">
              <div
                className={`h-1.5 rounded-full flex-1 transition-all duration-300 ${
                  step >= 1 ? 'bg-[#d4af37]' : 'bg-[#2b4935]'
                }`}
              />
              <div
                className={`h-1.5 rounded-full flex-1 transition-all duration-300 ${
                  step >= 2 ? 'bg-[#d4af37]' : 'bg-[#2b4935]'
                }`}
              />
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* STEP 1: Patient Name & Phone (STRICTLY REQUIRED) + Service */}
        {/* ============================================================ */}
        {step === 1 && (
          <div className="space-y-4">
            {/* Required Notice */}
            <div className="p-3 rounded-xl bg-[#142319] border border-[#d4af37]/35 flex items-start gap-2.5 text-xs text-[#e3eee5]">
              <ShieldCheck className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
              <span>
                {isAr
                  ? 'الاسم ورقم الهاتف مطلوبان إجبارياً لتأكيد وتثبيت الحجز بجدول العيادة والتواصل معك.'
                  : 'Patient Name and Phone Number are strictly required to secure your appointment.'}
              </span>
            </div>

            {/* Patient Name - MANDATORY */}
            <div>
              <label className="block text-xs font-semibold text-[#fae8b4] mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>{isAr ? 'اسم المريض بالكامل' : 'Patient Full Name'}</span>
                  <span className="text-red-400 font-bold">*</span>
                </span>
                <span className="text-[10px] text-red-400 font-medium">
                  {isAr ? 'إجباري' : 'Required'}
                </span>
              </label>
              <input
                type="text"
                required
                placeholder={isAr ? 'مثال: كريم منصور' : 'e.g. Kareem Mansour'}
                value={patientName}
                onChange={(e) => {
                  setPatientName(e.target.value);
                  if (formErrors.name) setFormErrors({ ...formErrors, name: undefined });
                }}
                className={`w-full px-4 py-2.5 bg-[#142319] border rounded-xl text-sm text-[#f5f8f5] focus:outline-none transition-colors ${
                  formErrors.name
                    ? 'border-red-400 bg-red-950/20'
                    : 'border-[#d4af37]/35 focus:border-[#d4af37]'
                }`}
              />
              {formErrors.name && (
                <div className="text-[11px] text-red-400 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{formErrors.name}</span>
                </div>
              )}
            </div>

            {/* Patient Phone - MANDATORY */}
            <div>
              <label className="block text-xs font-semibold text-[#fae8b4] mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>{isAr ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}</span>
                  <span className="text-red-400 font-bold">*</span>
                </span>
                <span className="text-[10px] text-red-400 font-medium">
                  {isAr ? 'إجباري' : 'Required'}
                </span>
              </label>
              <input
                type="tel"
                required
                placeholder={isAr ? '01xxxxxxxxx (رقم الهاتف للتواصل)' : '01xxxxxxxxx (Contact phone)'}
                value={patientPhone}
                onChange={(e) => {
                  setPatientPhone(e.target.value);
                  if (formErrors.phone) setFormErrors({ ...formErrors, phone: undefined });
                }}
                className={`w-full px-4 py-2.5 bg-[#142319] border rounded-xl text-sm text-[#f5f8f5] font-mono focus:outline-none transition-colors ${
                  formErrors.phone
                    ? 'border-red-400 bg-red-950/20'
                    : 'border-[#d4af37]/35 focus:border-[#d4af37]'
                }`}
              />
              {formErrors.phone && (
                <div className="text-[11px] text-red-400 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{formErrors.phone}</span>
                </div>
              )}
            </div>

            {/* Service Selection Dropdown / Grid */}
            <div>
              <label className="block text-xs font-semibold text-[#fae8b4] mb-1.5">
                {isAr ? 'الخدمة أو الكشف المطلوب:' : 'Select Treatment or Consultation:'}
              </label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#142319] border border-[#d4af37]/35 rounded-xl text-xs sm:text-sm text-[#f5f8f5] focus:outline-none focus:border-[#d4af37]"
              >
                {CLINICAL_SERVICES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {isAr ? s.titleAr : s.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Email (Optional) */}
            <div>
              <label className="block text-xs text-[#9eb6a3] mb-1 flex items-center gap-1.5">
                <Mail className="w-3 h-3 text-[#d4af37]" />
                <span>{isAr ? 'البريد الإلكتروني (اختياري)' : 'Email Address (Optional)'}</span>
              </label>
              <input
                type="email"
                placeholder="name@example.com"
                value={patientEmail}
                onChange={(e) => setPatientEmail(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#142319] border border-[#d4af37]/25 rounded-xl text-xs text-[#f5f8f5] focus:outline-none"
              />
            </div>

            {/* Navigation to Step 2 - Strictly guarded by validation */}
            <div className="pt-3 border-t border-[#2b4935] flex justify-end">
              <button
                type="button"
                onClick={handleProceedToStep2}
                disabled={!patientName.trim() || !patientPhone.trim()}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#0a120c] font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(212,175,55,0.3)] transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-[0_6px_20px_rgba(212,175,55,0.45)]"
              >
                <span>{isAr ? 'متابعة لاختيار اليوم' : 'Continue to Day & Schedule'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 2: Choose One Day (Optional single-day choice) */}
        {/* ============================================================ */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#fae8b4] flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>{isAr ? 'اختر يوماً واحداً يناسبك (أو أي يوم متاح):' : 'Choose One Preferred Day:'}</span>
              </label>
              <span className="text-[11px] text-[#8ea493]">
                {isAr ? 'اختياري ومرن' : 'Flexible / Single Selection'}
              </span>
            </div>

            {/* One-Day Selector Options (Buttons) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[280px] overflow-y-auto pr-1">
              {dayOptions.map((opt) => {
                const isSelected = selectedDayKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setSelectedDayKey(opt.key);
                      if (opt.slots && opt.slots.length > 0) {
                        setSelectedTimeSlot(opt.slots[0]);
                      } else {
                        setSelectedTimeSlot('During clinic hours');
                      }
                    }}
                    className={`p-3 rounded-xl text-left transition-all duration-200 border flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#142319] border-[#d4af37] shadow-[0_0_12px_rgba(212,175,55,0.28)] text-[#f5f8f5]'
                        : 'bg-[#203828] border-[#d4af37]/20 hover:border-[#d4af37]/45 text-[#dce8df]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-sm font-semibold text-[#f5f8f5]">
                          {isAr ? opt.labelAr : opt.labelEn}
                        </span>
                        {opt.badgeAr && (
                          <span className="px-1.5 py-0.2 bg-[#d4af37]/20 text-[#fae8b4] rounded text-[10px] font-mono">
                            {isAr ? opt.badgeAr : opt.badgeEn}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#9eb6a3] block mt-0.5">
                        {isAr ? opt.timingAr : opt.timingEn}
                      </span>
                    </div>

                    {isSelected && (
                      <div className="w-5 h-5 rounded-full bg-[#d4af37] flex items-center justify-center text-[#0a120c] shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Preferred Time Window if specific day selected */}
            {activeDayOption.slots && activeDayOption.slots.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-[#fae8b4] mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>
                    {isAr
                      ? `الوقت المفضل ليوم ${activeDayOption.labelAr} (اختياري):`
                      : `Preferred time for ${activeDayOption.labelEn} (Optional):`}
                  </span>
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5" dir="ltr">
                  {activeDayOption.slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedTimeSlot(slot)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-mono tabular-nums border transition-all text-center ${
                        selectedTimeSlot === slot
                          ? 'bg-[#142319] border-[#d4af37] text-[#fae8b4] font-bold shadow-[0_0_10px_rgba(212,175,55,0.2)]'
                          : 'bg-[#203828] border-[#d4af37]/20 hover:border-[#d4af37]/45 text-[#dce8df]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSelectedTimeSlot('During clinic hours')}
                    className={`col-span-3 sm:col-span-4 py-1.5 px-2.5 rounded-lg text-xs border transition-all text-center ${
                      selectedTimeSlot === 'During clinic hours'
                        ? 'bg-[#142319] border-[#d4af37] text-[#fae8b4] font-bold'
                        : 'bg-[#203828] border-[#d4af37]/20 hover:border-[#d4af37]/45 text-[#dce8df]'
                    }`}
                  >
                    {isAr ? 'أي وقت متاح' : 'Any slot'}
                  </button>
                </div>
              </div>
            )}

            {/* Optional Specific Date Picker */}
            <div>
              <label className="block text-xs text-[#a0b8a5] mb-1 flex items-center gap-1.5">
                <CalendarIcon className="w-3 h-3 text-[#d4af37]" />
                <span>{isAr ? 'تاريخ محدد بعينه (اختياري تماماً):' : 'Specific Calendar Date (Optional):'}</span>
              </label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={selectedSpecificDate}
                onChange={(e) => setSelectedSpecificDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#142319] border border-[#d4af37]/25 rounded-xl text-xs text-[#f5f8f5] focus:outline-none"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs text-[#a0b8a5] mb-1">
                {isAr ? 'ملاحظات أو شكاوى خاصة (اختياري):' : 'Clinical Concerns / Notes (Optional):'}
              </label>
              <textarea
                rows={2}
                placeholder={
                  isAr
                    ? 'مثال: تنظيف وتلميع أسنان، أو تركيبات زيركون، أو استشارة تجميل...'
                    : 'e.g., Scaling and polishing, or fixed crowns consultation...'
                }
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-1.5 bg-[#142319] border border-[#d4af37]/25 rounded-xl text-xs text-[#f5f8f5] focus:outline-none"
              />
            </div>

            {submitError && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-[#2b4935]">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={isSaving}
                className="px-4 py-2 text-xs text-[#a0b6a3] hover:text-[#fae8b4] transition-colors disabled:opacity-50"
              >
                {isAr ? 'السابق' : 'Back'}
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#0a120c] font-semibold text-xs tracking-wider uppercase flex items-center gap-2 hover:shadow-[0_4px_16px_rgba(212,175,55,0.3)] transition-all disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 text-[#0a120c] animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-[#0a120c]" />
                )}
                <span>
                  {isSaving
                    ? isAr
                      ? 'جاري التسجيل والإرسال...'
                      : 'Saving & Dispatching...'
                    : isAr
                    ? 'تأكيد وتسجيل الحجز في الجدول'
                    : 'Book Directly on Schedule'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 3: Success Confirmation & Direct WhatsApp Sync */}
        {/* ============================================================ */}
        {step === 3 && confirmedAppointment && (
          <div className="space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-[#142319] border border-[#d4af37]/60 flex items-center justify-center mx-auto text-[#fae8b4] shadow-[0_0_20px_rgba(212,175,55,0.3)]">
              <CheckCircle2 className="w-7 h-7 text-[#d4af37]" />
            </div>

            <div>
              <p className="text-xs uppercase tracking-widest text-[#d5e3d8]">
                {isAr ? 'كود الحجز المسجل بجدول العيادة' : 'AUTOMATICALLY BOOKED ON SCHEDULE'}
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#fae8b4] tracking-widest mt-0.5">
                {confirmedAppointment.referenceCode}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#142319] border border-[#d4af37]/35 text-left text-xs space-y-2">
              <div className="flex justify-between border-b border-[#2b4935] pb-1.5">
                <span className="text-[#d5e3d8]">{isAr ? 'المريض:' : 'Patient:'}</span>
                <span className="font-semibold text-[#f5f8f5]">{confirmedAppointment.patientName}</span>
              </div>
              <div className="flex justify-between border-b border-[#2b4935] pb-1.5">
                <span className="text-[#d5e3d8]">{isAr ? 'الهاتف:' : 'Phone:'}</span>
                <span className="font-mono text-[#fae8b4]">{confirmedAppointment.patientPhone}</span>
              </div>
              <div className="flex justify-between border-b border-[#2b4935] pb-1.5">
                <span className="text-[#d5e3d8]">{isAr ? 'العلاج المطلوب:' : 'Service:'}</span>
                <span className="font-medium text-[#f5f8f5]">
                  {isAr ? confirmedAppointment.serviceNameAr : confirmedAppointment.serviceName}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#2b4935] pb-1.5">
                <span className="text-[#d5e3d8]">{isAr ? 'اليوم المفضل:' : 'Preferred Day:'}</span>
                <span className="font-medium text-[#fae8b4]">
                  {confirmedAppointment.preferredDay || 'Any Day'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#d5e3d8]">{isAr ? 'حالة الحجز:' : 'Status on Schedule:'}</span>
                <span className="text-emerald-300 font-semibold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مدرج بالجدول للمراجعة والتأكيد' : 'Booked on Team Schedule'}</span>
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#142319] border border-[#2b4935] text-xs text-[#e3eee5]">
              {isAr
                ? whatsAppSentAuto
                  ? 'تم حفظ موعدك تلقائياً في تقويم عيادة د. ماريو أيوب وفتح رسالة واتساب العيادة بالتفاصيل.'
                  : 'تم حفظ موعدك تلقائياً في تقويم عيادة د. ماريو أيوب. اضغط الزر أدناه لإرسال التفاصيل عبر واتساب.'
                : whatsAppSentAuto
                ? 'Saved automatically to Dr. Mario’s Clinic Calendar and initiated your WhatsApp notification.'
                : 'Saved automatically to Dr. Mario’s Clinic Calendar. Tap below if WhatsApp did not open automatically.'}
            </div>

            {/* Actions (Add to Calendar button removed per clinic preference) */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              <a
                href={getWhatsAppMessageUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-[#08120b] font-semibold text-xs tracking-wide flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(37,211,102,0.3)] transition-all"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{isAr ? 'إرسال تأكيد لواتساب العيادة' : 'Send WhatsApp to Clinic'}</span>
              </a>

              <button
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#142319] text-[#e3eee5] hover:text-[#fae8b4] text-xs font-medium transition-colors"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
