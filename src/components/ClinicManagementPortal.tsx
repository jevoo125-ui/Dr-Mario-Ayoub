import React, { useState, useMemo } from 'react';
import { Appointment, AppointmentStatus, PaymentStatus, Language } from '../types';
import { CLINICAL_SERVICES } from '../data/clinicData';
import {
  X,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Users,
  Search,
  Plus,
  Phone,
  MessageSquare,
  FileSpreadsheet,
  Trash2,
  CreditCard,
  Edit3,
  LogOut,
  ShieldCheck,
  KeyRound,
  PanelLeftClose,
  PanelLeftOpen,
  Check,
} from 'lucide-react';

interface ClinicManagementPortalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  appointments: Appointment[];
  onUpdateStatus: (appointmentId: string, newStatus: AppointmentStatus) => void;
  onUpdatePatientCost?: (
    appointmentId: string,
    totalCost: number,
    paidAmount: number,
    paymentStatus: PaymentStatus
  ) => void;
  onRescheduleAppointment?: (appointmentId: string, date: string, timeSlot: string) => void;
  onUpdateAppointment?: (appointment: Appointment) => void;
  onAddAppointment: (appointment: Appointment) => void;
  onDeleteAppointment: (appointmentId: string) => void;
  onLogout: () => void;
  authToken?: string | null;
  currentTeamEmail?: string | null;
  cloudSyncStatus?: 'cloud' | 'saving' | 'local' | 'error';
  onLinkGoogleSync?: () => void;
}

type CalendarViewMode = 'week' | 'day' | 'month' | 'list';

function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const diff = (d.getDay() + 1) % 7;
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// All 48 half-hour slots covering every hour of the calendar (12:00 AM – 11:30 PM)
const CALENDAR_SLOT_MINUTES = Array.from({ length: 48 }, (_, i) => i * 30);

function formatSlotMinutesLabel(totalMinutes: number): string {
  const hour24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

const HALF_HOUR_TIME_OPTIONS = CALENDAR_SLOT_MINUTES.map((minutes) => ({
  minutes,
  value: formatSlotMinutesLabel(minutes),
}));

function formatSlotDisplay(value: string, isAr: boolean): string {
  if (!isAr) return value;
  return value.replace('AM', 'ص').replace('PM', 'م');
}

function parseTimeSlotMinutes(timeSlot: string, dateStr: string): number {
  const match = timeSlot.match(/(\d{1,2}):(\d{2})\s*(AM|PM|ص|م)?/i);
  if (match) {
    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const period = match[3]?.toUpperCase();
    if ((period === 'PM' || period === 'م') && h < 12) h += 12;
    else if ((period === 'AM' || period === 'ص') && h === 12) h = 0;
    else if (!period && h >= 1 && h <= 7) h += 12;

    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      const total = h * 60 + m;
      return Math.min(1410, Math.max(0, Math.floor(total / 30) * 30));
    }
  }
  // Flexible slot fallback based on clinic hours for that day
  const d = new Date(`${dateStr}T12:00:00`);
  const dow = d.getDay(); // 0=Sun, 3=Wed, 4=Thu -> 2PM; Sat/Mon/Tue -> 5PM
  if (dow === 0 || dow === 3 || dow === 4) return 14 * 60;
  return 17 * 60;
}

function isClinicOpenSlot(date: Date, totalMinutes: number): boolean {
  const dow = date.getDay(); // 0=Sun..6=Sat
  if (dow === 5) return false; // Friday off
  if (dow === 6 || dow === 1 || dow === 2) {
    // Sat, Mon, Tue: 5 PM – 10 PM
    return totalMinutes >= 17 * 60 && totalMinutes < 22 * 60;
  }
  // Sun, Wed, Thu: 2 PM – 8 PM
  return totalMinutes >= 14 * 60 && totalMinutes < 20 * 60;
}

export const ClinicManagementPortal: React.FC<ClinicManagementPortalProps> = ({
  isOpen,
  onClose,
  lang,
  appointments,
  onUpdateStatus,
  onUpdatePatientCost,
  onRescheduleAppointment,
  onUpdateAppointment,
  onAddAppointment,
  onDeleteAppointment,
  onLogout,
  authToken,
  currentTeamEmail,
  cloudSyncStatus: _cloudSyncStatus,
  onLinkGoogleSync: _onLinkGoogleSync,
}) => {
  const isAr = lang === 'ar';

  // Google Calendar Navigation & View State
  const [viewMode, setViewMode] = useState<CalendarViewMode>('week');
  const [activeDate, setActiveDate] = useState<Date>(() => new Date());
  const [miniCalMonth, setMiniCalMonth] = useState<Date>(() => new Date());
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [mobileWeekMode, setMobileWeekMode] = useState<'agenda' | 'grid'>('agenda');
  const [searchTerm, setSearchTerm] = useState('');
  const weekGridScrollRef = React.useRef<HTMLDivElement | null>(null);
  const dayViewScrollRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const scrollToAfternoon = (container: HTMLDivElement | null) => {
      if (!container) return;
      const target = container.querySelector('[data-slot-minutes="780"]') as HTMLElement | null;
      if (target) {
        const containerRect = container.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const offset = targetRect.top - containerRect.top + container.scrollTop;
        container.scrollTop = Math.max(0, offset - 52);
      }
    };
    const id = window.setTimeout(() => {
      if (viewMode === 'week') scrollToAfternoon(weekGridScrollRef.current);
      if (viewMode === 'day') scrollToAfternoon(dayViewScrollRef.current);
    }, 60);
    return () => window.clearTimeout(id);
  }, [isOpen, viewMode, mobileWeekMode]);

  // Status filter checkboxes (like Google Calendar "My Calendars")
  const [visibleStatuses, setVisibleStatuses] = useState<Record<AppointmentStatus, boolean>>({
    confirmed: true,
    'in-clinic': true,
    'in-chair': true,
    completed: true,
    cancelled: false,
  });

  // Event Detail Modal (Click on any calendar event)
  const [selectedEvent, setSelectedEvent] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [editPatientName, setEditPatientName] = useState('');
  const [editPatientPhone, setEditPatientPhone] = useState('');
  const [editServiceId, setEditServiceId] = useState(CLINICAL_SERVICES[0].id);
  const [editNotes, setEditNotes] = useState('');
  const [eventSavedNotice, setEventSavedNotice] = useState(false);

  // Edit Cost Modal State
  const [editingCostApt, setEditingCostApt] = useState<Appointment | null>(null);
  const [editTotalCost, setEditTotalCost] = useState<number>(0);
  const [editPaidAmount, setEditPaidAmount] = useState<number>(0);

  // Quick Add / Click-Slot Create Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientPhone, setNewPatientPhone] = useState('');
  const [newServiceId, setNewServiceId] = useState(CLINICAL_SERVICES[0].id);
  const [newDate, setNewDate] = useState(toDateStr(new Date()));
  const [newTimeSlot, setNewTimeSlot] = useState('05:00 PM');
  const [newNotes, setNewNotes] = useState('');
  const [newTotalCost, setNewTotalCost] = useState<number>(1500);
  const [newPaidAmount, setNewPaidAmount] = useState<number>(0);

  // Team Access Settings Modal (Assign custom email & password)
  const [showTeamSettings, setShowTeamSettings] = useState(false);
  const [teamEmailsInput, setTeamEmailsInput] = useState(currentTeamEmail || 'drmarioayoub@gmail.com');
  const [teamNewPassword, setTeamNewPassword] = useState('');
  const [teamSaveStatus, setTeamSaveStatus] = useState<string | null>(null);

  const todayStr = toDateStr(new Date());

  const filteredAppointments = useMemo(() => {
    return appointments.filter((apt) => {
      if (!visibleStatuses[apt.status]) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        apt.patientName.toLowerCase().includes(q) ||
        apt.patientPhone.includes(searchTerm) ||
        apt.referenceCode.toLowerCase().includes(q) ||
        apt.serviceName.toLowerCase().includes(q) ||
        apt.serviceNameAr.includes(searchTerm)
      );
    });
  }, [appointments, visibleStatuses, searchTerm]);

  if (!isOpen) return null;

  // Metrics
  const totalCount = appointments.length;
  const todayCount = appointments.filter((a) => a.date === todayStr).length;
  const totalInvoiced = appointments.reduce((sum, a) => sum + (a.totalCost || 0), 0);
  const totalCollected = appointments.reduce((sum, a) => sum + (a.paidAmount || 0), 0);
  const totalPending = Math.max(0, totalInvoiced - totalCollected);

  // Navigation Handlers
  const handleToday = () => {
    const now = new Date();
    setActiveDate(now);
    setMiniCalMonth(now);
  };

  const handleNavigate = (dir: -1 | 1) => {
    if (viewMode === 'day') {
      setActiveDate((d) => addDays(d, dir));
    } else if (viewMode === 'week') {
      setActiveDate((d) => addDays(d, dir * 7));
    } else {
      setActiveDate((d) => {
        const next = new Date(d);
        next.setMonth(next.getMonth() + dir);
        return next;
      });
    }
  };

  const weekStart = startOfWeek(activeDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Header Title
  const getHeaderRangeLabel = () => {
    const locale = isAr ? 'ar-EG' : 'en-US';
    if (viewMode === 'day') {
      return activeDate.toLocaleDateString(locale, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
    if (viewMode === 'week') {
      const start = weekDays[0];
      const end = weekDays[6];
      const sLabel = start.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
      const eLabel = end.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });
      return `${sLabel} – ${eLabel}`;
    }
    return activeDate.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  };

  // Mini calendar grid helper
  const buildMonthGrid = (refDate: Date) => {
    const year = refDate.getFullYear();
    const month = refDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const gridStart = startOfWeek(firstOfMonth);
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  };

  const miniGridDays = buildMonthGrid(miniCalMonth);
  const mainMonthDays = buildMonthGrid(activeDate);

  const openQuickCreate = (dateStr?: string, timeSlot?: string) => {
    setNewDate(dateStr || toDateStr(activeDate));
    setNewTimeSlot(timeSlot || '05:00 PM');
    setShowAddModal(true);
  };

  const openEventDetails = (apt: Appointment) => {
    setSelectedEvent(apt);
    setRescheduleDate(apt.date);
    setRescheduleTime(apt.timeSlot);
    setEditPatientName(apt.patientName);
    setEditPatientPhone(apt.patientPhone);
    setEditServiceId(apt.serviceId || CLINICAL_SERVICES[0].id);
    setEditNotes(apt.notes || '');
    setEventSavedNotice(false);
  };

  const handleSaveSelectedEventChanges = (overrideFields?: Partial<Appointment>) => {
    if (!selectedEvent) return;
    const serv =
      CLINICAL_SERVICES.find((s) => s.id === (overrideFields?.serviceId ?? editServiceId)) ||
      CLINICAL_SERVICES[0];

    const updatedApt: Appointment = {
      ...selectedEvent,
      patientName: (overrideFields?.patientName ?? editPatientName).trim() || selectedEvent.patientName,
      patientPhone: (overrideFields?.patientPhone ?? editPatientPhone).trim() || selectedEvent.patientPhone,
      serviceId: serv.id,
      serviceName: serv.title,
      serviceNameAr: serv.titleAr,
      date: overrideFields?.date ?? rescheduleDate,
      timeSlot: (overrideFields?.timeSlot ?? rescheduleTime).trim() || selectedEvent.timeSlot,
      notes: (overrideFields?.notes ?? editNotes).trim() || undefined,
      status: overrideFields?.status ?? selectedEvent.status,
      totalCost: overrideFields?.totalCost ?? selectedEvent.totalCost,
      paidAmount: overrideFields?.paidAmount ?? selectedEvent.paidAmount,
      paymentStatus: overrideFields?.paymentStatus ?? selectedEvent.paymentStatus,
    };

    if (onUpdateAppointment) {
      onUpdateAppointment(updatedApt);
    } else {
      if (updatedApt.date !== selectedEvent.date || updatedApt.timeSlot !== selectedEvent.timeSlot) {
        onRescheduleAppointment?.(selectedEvent.id, updatedApt.date, updatedApt.timeSlot);
      }
      if (updatedApt.status !== selectedEvent.status) {
        onUpdateStatus(selectedEvent.id, updatedApt.status);
      }
    }

    setSelectedEvent(updatedApt);
    setEventSavedNotice(true);
    window.setTimeout(() => setEventSavedNotice(false), 2500);
  };

  const handleOpenTeamSettings = async () => {
    setTeamSaveStatus(null);
    setTeamNewPassword('');
    setShowTeamSettings(true);
    if (authToken) {
      try {
        const res = await fetch('/api/team-auth/session', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.authorizedEmails)) {
            setTeamEmailsInput(data.authorizedEmails.join(', '));
          }
        }
      } catch {
        // ignore
      }
    }
  };

  const handleSaveTeamCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamSaveStatus(null);
    if (!authToken) return;
    try {
      const res = await fetch('/api/team-auth/update-credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          authorizedEmails: teamEmailsInput,
          newPassword: teamNewPassword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setTeamSaveStatus(isAr ? data.errorAr || data.errorEn : data.errorEn || 'Error updating settings');
        return;
      }
      setTeamEmailsInput((data.authorizedEmails || []).join(', '));
      setTeamNewPassword('');
      setTeamSaveStatus(
        isAr
          ? 'تم تحديث بيانات وإيميلات فريق د. ماريو بنجاح!'
          : 'Dr. Mario team emails & password updated successfully!'
      );
    } catch {
      setTeamSaveStatus(isAr ? 'حدث خطأ في الاتصال بالخادم.' : 'Network error updating credentials.');
    }
  };

  const handleCreateWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName.trim() || !newPatientPhone.trim()) return;

    const serv = CLINICAL_SERVICES.find((s) => s.id === newServiceId) || CLINICAL_SERVICES[0];
    const pStatus: PaymentStatus =
      newPaidAmount >= newTotalCost && newTotalCost > 0
        ? 'paid'
        : newPaidAmount > 0
        ? 'partial'
        : 'unpaid';

    const newApt: Appointment = {
      id: `apt-${Date.now()}`,
      referenceCode: `MA-${Math.floor(1000 + Math.random() * 9000)}`,
      patientName: newPatientName.trim(),
      patientPhone: newPatientPhone.trim(),
      serviceId: serv.id,
      serviceName: serv.title,
      serviceNameAr: serv.titleAr,
      date: newDate,
      timeSlot: newTimeSlot,
      status: 'confirmed',
      notes: newNotes.trim() ? `[Calendar] ${newNotes.trim()}` : '[Calendar]',
      preferredLanguage: lang,
      createdAt: new Date().toISOString(),
      isVip: true,
      totalCost: newTotalCost,
      paidAmount: newPaidAmount,
      paymentStatus: pStatus,
    };

    onAddAppointment(newApt);
    setShowAddModal(false);
    setNewPatientName('');
    setNewPatientPhone('');
    setNewNotes('');
  };

  const handleSaveCost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCostApt) return;

    const pStatus: PaymentStatus =
      editPaidAmount >= editTotalCost && editTotalCost > 0
        ? 'paid'
        : editPaidAmount > 0
        ? 'partial'
        : 'unpaid';

    if (selectedEvent && selectedEvent.id === editingCostApt.id) {
      handleSaveSelectedEventChanges({
        totalCost: editTotalCost,
        paidAmount: editPaidAmount,
        paymentStatus: pStatus,
      });
    } else if (onUpdatePatientCost) {
      onUpdatePatientCost(editingCostApt.id, editTotalCost, editPaidAmount, pStatus);
    }
    setEditingCostApt(null);
  };

  const exportCsv = () => {
    const headers = [
      'Reference Code',
      'Patient Name',
      'Phone',
      'Treatment',
      'Date',
      'Time Slot',
      'Status',
      'Total Cost (EGP)',
      'Paid Amount (EGP)',
      'Remaining (EGP)',
      'Payment Status',
      'Notes',
    ];
    const rows = filteredAppointments.map((a) => {
      const tot = a.totalCost || 0;
      const pd = a.paidAmount || 0;
      return [
        a.referenceCode,
        `"${a.patientName}"`,
        `"${a.patientPhone}"`,
        `"${a.serviceName}"`,
        a.date,
        a.timeSlot,
        a.status,
        tot,
        pd,
        tot - pd,
        a.paymentStatus || 'unpaid',
        `"${a.notes || ''}"`,
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Dr_Mario_Clinic_Calendar_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getEventColors = (status: AppointmentStatus) => {
    switch (status) {
      case 'in-chair':
        return {
          card: 'bg-emerald-800 border-l-4 border-l-emerald-300 border-emerald-700 text-white hover:bg-emerald-700',
          dot: 'bg-emerald-600',
          label: isAr ? 'بالكرسي مع د. ماريو' : 'In Chair',
        };
      case 'in-clinic':
        return {
          card: 'bg-amber-100 border-l-4 border-l-amber-600 border-amber-300 text-amber-950 hover:bg-amber-200',
          dot: 'bg-amber-500',
          label: isAr ? 'في العيادة (انتظار)' : 'Waiting / In Clinic',
        };
      case 'completed':
        return {
          card: 'bg-slate-200 border-l-4 border-l-slate-600 border-slate-300 text-slate-900 hover:bg-slate-300',
          dot: 'bg-slate-500',
          label: isAr ? 'تم الكشف' : 'Completed',
        };
      case 'cancelled':
        return {
          card: 'bg-rose-100 border-l-4 border-l-rose-600 border-rose-300 text-rose-900 line-through opacity-80',
          dot: 'bg-rose-500',
          label: isAr ? 'ملغي' : 'Cancelled',
        };
      default:
        return {
          card: 'bg-[#142319] border-l-4 border-l-[#d4af37] border-[#1d3425] text-[#faf8f3] hover:bg-[#1a2e21]',
          dot: 'bg-[#142319]',
          label: isAr ? 'موعد مؤكد' : 'Confirmed',
        };
    }
  };

  const statusFiltersList: { key: AppointmentStatus; label: string; dot: string }[] = [
    { key: 'confirmed', label: isAr ? 'مواعيد مؤكدة' : 'Confirmed', dot: 'bg-[#142319]' },
    { key: 'in-clinic', label: isAr ? 'بالاستراحة' : 'In Clinic', dot: 'bg-amber-500' },
    { key: 'in-chair', label: isAr ? 'بالكرسي' : 'In Chair', dot: 'bg-emerald-600' },
    { key: 'completed', label: isAr ? 'مكتمل' : 'Completed', dot: 'bg-slate-500' },
    { key: 'cancelled', label: isAr ? 'ملغي' : 'Cancelled', dot: 'bg-rose-500' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center p-0 sm:p-3 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[1400px] h-[100dvh] sm:h-[94dvh] max-h-[100dvh] sm:max-h-[94dvh] bg-[#faf8f3] sm:border border-[#d4af37]/50 rounded-none sm:rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ========================================================= */}
        {/* GOOGLE CALENDAR STYLE TOP HEADER BAR (DARK GREEN BRAND BAR) */}
        {/* ========================================================= */}
        <div className="px-2.5 sm:px-5 py-2.5 sm:py-3 bg-[#142319] border-b border-[#2b4935] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 sm:gap-2.5 shrink-0">
          {/* Row 1 on Mobile / Left Cluster on Desktop */}
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
              <button
                onClick={() => setSidebarOpen((v) => !v)}
                className="p-2 rounded-lg bg-[#1d3425] hover:bg-[#25422f] text-[#fae8b4] border border-[#d4af37]/25 transition-colors shrink-0"
                title={isAr ? 'إظهار/إخفاء القائمة الجانبية' : 'Toggle Calendar Sidebar'}
              >
                {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
              </button>

              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#1d3425] border border-[#d4af37]/40 flex items-center justify-center text-[#d4af37] shrink-0">
                  <CalendarIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif text-[13px] sm:text-lg font-bold text-[#fae8b4] leading-tight">
                    {isAr ? 'عيادة د. ماريو أيوب' : 'Clinic Dr Mario Ayoub'}
                  </h2>
                  <span className="hidden sm:flex text-[10px] text-emerald-300 items-center gap-1 truncate">
                    <ShieldCheck className="w-3 h-3 shrink-0" />
                    <span className="truncate">{currentTeamEmail || (isAr ? 'فريق د. ماريو' : 'Team Verified')}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile-only Quick Utility Actions (visible right of title on < lg) */}
            <div className="flex lg:hidden items-center gap-1.5 shrink-0">
              <button
                onClick={() => openQuickCreate()}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#d4af37] text-[#0a120c] font-bold shadow-sm"
                title={isAr ? 'حجز جديد' : 'Add Appointment'}
              >
                <Plus className="w-4 h-4" />
              </button>

              <button
                onClick={handleOpenTeamSettings}
                className="p-2 rounded-lg bg-[#203828] hover:bg-[#1e3927] border border-[#d4af37]/30 text-[#fae8b4]"
                title={isAr ? 'صلاحيات الفريق' : 'Team Access'}
              >
                <KeyRound className="w-3.5 h-3.5 text-[#d4af37]" />
              </button>

              <button
                onClick={onLogout}
                className="p-2 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/30 text-rose-300"
                title={isAr ? 'خروج' : 'Sign Out'}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={onClose}
                className="p-1.5 rounded-lg bg-[#203828] hover:bg-[#1e3826] text-[#a0b6a3] hover:text-[#fae8b4]"
                aria-label="Close Portal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Row 2 on Mobile / Center+Right Cluster on Desktop: Date Nav + View Switcher + Desktop Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between lg:justify-end gap-2 min-w-0 flex-1">
            {/* Today + Prev/Next + Date Range */}
            <div className="flex items-center justify-between sm:justify-start gap-1.5 min-w-0">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={handleToday}
                  className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#203828] hover:bg-[#1d3825] border border-[#d4af37]/30 text-[11px] sm:text-xs font-semibold text-[#fae8b4] transition-colors"
                >
                  {isAr ? 'اليوم' : 'Today'}
                </button>

                <button
                  onClick={() => handleNavigate(-1)}
                  className="p-1.5 rounded-lg bg-[#203828] hover:bg-[#1b3322] text-[#cad8cc] hover:text-[#fae8b4]"
                  aria-label="Previous"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleNavigate(1)}
                  className="p-1.5 rounded-lg bg-[#203828] hover:bg-[#1b3322] text-[#cad8cc] hover:text-[#fae8b4]"
                  aria-label="Next"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <span className="font-serif text-xs sm:text-base font-semibold text-[#f4f8f5] px-1 truncate">
                {getHeaderRangeLabel()}
              </span>
            </div>

            {/* Search + View Switcher + Desktop Actions */}
            <div className="flex items-center gap-2 min-w-0">
              <div className="relative hidden xl:block w-44">
                <Search className="w-3.5 h-3.5 text-[#8ba290] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={isAr ? 'بحث...' : 'Search patient...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 bg-[#203828] border border-[#d4af37]/25 rounded-lg text-xs text-[#f5f8f5] placeholder-[#718b76] focus:outline-none focus:border-[#d4af37]"
                />
              </div>

              {/* Google Calendar View Switcher (Full-width equal buttons on mobile) */}
              <div className="flex-1 sm:flex-initial grid grid-cols-4 sm:flex items-center bg-[#203828] border border-[#d4af37]/25 rounded-lg p-0.5 text-[11px] sm:text-xs">
                {(
                  [
                    { id: 'day', label: isAr ? 'يوم' : 'Day' },
                    { id: 'week', label: isAr ? 'أسبوع' : 'Week' },
                    { id: 'month', label: isAr ? 'شهر' : 'Month' },
                    { id: 'list', label: isAr ? 'جدول' : 'List' },
                  ] as { id: CalendarViewMode; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setViewMode(tab.id)}
                    className={`px-2 sm:px-2.5 py-1 rounded-md font-medium transition-colors text-center ${
                      viewMode === tab.id
                        ? 'bg-[#d4af37] text-[#0a120c] font-bold'
                        : 'text-[#b9cbbd] hover:text-[#fae8b4]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Desktop Utility Actions */}
              <div className="hidden lg:flex items-center gap-2 shrink-0">
                <button
                  onClick={handleOpenTeamSettings}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#203828] hover:bg-[#1e3927] border border-[#d4af37]/30 text-xs text-[#fae8b4]"
                  title={isAr ? 'إدارة بريد وكلمة مرور الفريق' : 'Assign Team Email & Password'}
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span className="hidden xl:inline">{isAr ? 'صلاحيات الفريق' : 'Team Access'}</span>
                </button>

                <button
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#203828] border border-[#d4af37]/25 text-xs text-[#cad8cd] hover:text-[#fae8b4]"
                  title="Export CSV"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#d4af37]" />
                </button>

                <button
                  onClick={onLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/30 text-xs text-rose-300"
                  title={isAr ? 'خروج' : 'Sign Out'}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{isAr ? 'خروج' : 'Sign Out'}</span>
                </button>

                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg bg-[#203828] hover:bg-[#1e3826] text-[#a0b6a3] hover:text-[#fae8b4]"
                  aria-label="Close Portal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* MAIN GOOGLE CALENDAR BODY (OFF-WHITE CANVAS + DARK GREEN ACCENTS) */}
        {/* ========================================================= */}
        <div className="flex-1 flex overflow-hidden relative min-h-0 bg-[#faf8f3]">
          {/* Mobile Slide-Over Sidebar Drawer */}
          {sidebarOpen && (
            <div
              className="md:hidden fixed inset-0 z-30 bg-black/55 backdrop-blur-xs"
              onClick={() => setSidebarOpen(false)}
            >
              <aside
                className="w-[285px] max-w-[85vw] h-full bg-[#f3f1ea] border-r border-[#d5ddd5] p-4 overflow-y-auto space-y-4 flex flex-col shadow-2xl text-[#142319]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#d5ddd5]">
                  <span className="text-xs font-semibold text-[#142319] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                    <span className="truncate max-w-[180px]">{currentTeamEmail || 'Team Verified'}</span>
                  </span>
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="p-1.5 rounded-lg bg-[#e5e8e1] text-[#142319] hover:bg-[#d5ddd5]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={() => {
                    setSidebarOpen(false);
                    openQuickCreate();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#142319] hover:bg-[#1d3425] text-[#fae8b4] border border-[#d4af37]/50 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md"
                >
                  <Plus className="w-4 h-4 stroke-[2.5] text-[#d4af37]" />
                  <span>{isAr ? 'حجز موعد جديد' : 'Create Appointment'}</span>
                </button>

                {/* Mini Monthly Calendar Picker */}
                <div className="p-3 rounded-xl bg-[#faf8f3] border border-[#d5ddd5]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[#142319]">
                      {miniCalMonth.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() =>
                          setMiniCalMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
                        }
                        className="p-1 rounded hover:bg-[#e8ece5] text-[#284230]"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          setMiniCalMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
                        }
                        className="p-1 rounded hover:bg-[#e8ece5] text-[#284230]"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold text-[#5b7561] mb-1">
                    {['S', 'S', 'M', 'T', 'W', 'T', 'F'].map((d, idx) => (
                      <span key={idx}>{d}</span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-0.5 text-center">
                    {miniGridDays.map((dayDate) => {
                      const ds = toDateStr(dayDate);
                      const inMonth = dayDate.getMonth() === miniCalMonth.getMonth();
                      const isToday = ds === todayStr;
                      const isActive = ds === toDateStr(activeDate);
                      const hasEvents = appointments.some((a) => a.date === ds);

                      return (
                        <button
                          key={ds}
                          onClick={() => {
                            setActiveDate(dayDate);
                            if (viewMode === 'month') setViewMode('day');
                            setSidebarOpen(false);
                          }}
                          className={`relative h-7 w-7 mx-auto rounded-full text-[11px] flex items-center justify-center transition-colors ${
                            isToday
                              ? 'bg-[#142319] text-[#fae8b4] font-bold ring-1 ring-[#d4af37]'
                              : isActive
                              ? 'bg-[#d4af37]/30 text-[#142319] font-bold ring-1 ring-[#142319]'
                              : inMonth
                              ? 'text-[#142319] hover:bg-[#e6ebe4]'
                              : 'text-[#8ea193]'
                          }`}
                        >
                          <span>{dayDate.getDate()}</span>
                          {hasEvents && !isToday && (
                            <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-[#142319]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Status Calendars Filter */}
                <div className="space-y-2">
                  <p className="text-[11px] uppercase tracking-wider font-bold text-[#284230]">
                    {isAr ? 'حالات المواعيد' : 'Clinic Calendars'}
                  </p>
                  <div className="space-y-1">
                    {statusFiltersList.map((st) => {
                      const checked = visibleStatuses[st.key];
                      return (
                        <label
                          key={st.key}
                          className="flex items-center gap-2.5 text-xs text-[#142319] font-medium cursor-pointer py-1 px-2 rounded-lg hover:bg-[#e8ece5]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setVisibleStatuses((prev) => ({ ...prev, [st.key]: !prev[st.key] }))
                            }
                            className="accent-[#142319] w-3.5 h-3.5 rounded"
                          />
                          <span className={`w-2.5 h-2.5 rounded-full ${st.dot}`} />
                          <span>{st.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Billing Summary Card (Dark Green Brand Accent on Off-White Sidebar) */}
                <div className="p-3 rounded-xl bg-[#142319] border border-[#d4af37]/40 space-y-2 text-xs text-[#faf8f3] shadow-md">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-[#d4af37]">
                    {isAr ? 'ملخص حسابات المرضى' : 'Financial Overview'}
                  </p>
                  <div className="flex justify-between">
                    <span className="text-[#b8ccb9]">{isAr ? 'اليوم:' : "Today's Visits:"}</span>
                    <span className="font-mono font-bold text-[#fae8b4]">{todayCount} / {totalCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#b8ccb9]">{isAr ? 'الإجمالي:' : 'Invoiced:'}</span>
                    <span className="font-mono text-[#faf8f3]">{totalInvoiced.toLocaleString()} EGP</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-300">{isAr ? 'المحصل:' : 'Collected:'}</span>
                    <span className="font-mono font-semibold text-emerald-300">{totalCollected.toLocaleString()} EGP</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-[#284431]">
                    <span className="text-amber-300">{isAr ? 'المتبقي:' : 'Due Balance:'}</span>
                    <span className="font-mono font-bold text-amber-300">{totalPending.toLocaleString()} EGP</span>
                  </div>
                </div>

                <button
                  onClick={exportCsv}
                  className="w-full py-2 px-3 rounded-xl bg-[#faf8f3] hover:bg-[#e8ece5] border border-[#142319]/25 text-xs font-semibold text-[#142319] flex items-center justify-center gap-2"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#142319]" />
                  <span>{isAr ? 'تصدير جدول Excel / CSV' : 'Export CSV Report'}</span>
                </button>
              </aside>
            </div>
          )}

          {/* Left Google Calendar Sidebar (Desktop) */}
          {sidebarOpen && (
            <aside className="w-64 shrink-0 bg-[#f3f1ea] border-r border-[#d5ddd5] p-4 overflow-y-auto space-y-5 hidden md:flex flex-col text-[#142319]">
              {/* + Create Button (Dark Green & Gold Luxury) */}
              <button
                onClick={() => openQuickCreate()}
                className="w-full py-2.5 px-4 rounded-xl bg-[#142319] hover:bg-[#1d3425] text-[#fae8b4] border border-[#d4af37]/50 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all"
              >
                <Plus className="w-4 h-4 stroke-[2.5] text-[#d4af37]" />
                <span>{isAr ? 'حجز موعد جديد' : 'Create Appointment'}</span>
              </button>

              {/* Mini Monthly Calendar Picker */}
              <div className="p-3 rounded-xl bg-[#faf8f3] border border-[#d5ddd5]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#142319]">
                    {miniCalMonth.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        setMiniCalMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
                      }
                      className="p-1 rounded hover:bg-[#e8ece5] text-[#284230]"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        setMiniCalMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
                      }
                      className="p-1 rounded hover:bg-[#e8ece5] text-[#284230]"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold text-[#5b7561] mb-1">
                  {['S', 'S', 'M', 'T', 'W', 'T', 'F'].map((d, idx) => (
                    <span key={idx}>{d}</span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-0.5 text-center">
                  {miniGridDays.map((dayDate) => {
                    const ds = toDateStr(dayDate);
                    const inMonth = dayDate.getMonth() === miniCalMonth.getMonth();
                    const isToday = ds === todayStr;
                    const isActive = ds === toDateStr(activeDate);
                    const hasEvents = appointments.some((a) => a.date === ds);

                    return (
                      <button
                        key={ds}
                        onClick={() => {
                          setActiveDate(dayDate);
                          if (viewMode === 'month') setViewMode('day');
                        }}
                        className={`relative h-7 w-7 mx-auto rounded-full text-[11px] flex items-center justify-center transition-colors ${
                          isToday
                            ? 'bg-[#142319] text-[#fae8b4] font-bold ring-1 ring-[#d4af37]'
                            : isActive
                            ? 'bg-[#d4af37]/30 text-[#142319] font-bold ring-1 ring-[#142319]'
                            : inMonth
                            ? 'text-[#142319] hover:bg-[#e6ebe4]'
                            : 'text-[#8ea193]'
                        }`}
                      >
                        <span>{dayDate.getDate()}</span>
                        {hasEvents && !isToday && (
                          <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-[#142319]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Status Calendars Filter (Google Calendar "My calendars") */}
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wider font-bold text-[#284230]">
                  {isAr ? 'حالات المواعيد' : 'Clinic Calendars'}
                </p>
                <div className="space-y-1">
                  {statusFiltersList.map((st) => {
                    const checked = visibleStatuses[st.key];
                    return (
                      <label
                        key={st.key}
                        className="flex items-center gap-2.5 text-xs text-[#142319] font-medium cursor-pointer py-1 px-2 rounded-lg hover:bg-[#e8ece5]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setVisibleStatuses((prev) => ({ ...prev, [st.key]: !prev[st.key] }))
                          }
                          className="accent-[#142319] w-3.5 h-3.5 rounded"
                        />
                        <span className={`w-2.5 h-2.5 rounded-full ${st.dot}`} />
                        <span>{st.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Billing Summary Card (Dark Green Brand Card on Off-White Sidebar) */}
              <div className="p-3 rounded-xl bg-[#142319] border border-[#d4af37]/40 space-y-2 text-xs text-[#faf8f3] shadow-md">
                <p className="text-[11px] uppercase tracking-wider font-semibold text-[#d4af37]">
                  {isAr ? 'ملخص حسابات المرضى' : 'Financial Overview'}
                </p>
                <div className="flex justify-between">
                  <span className="text-[#b8ccb9]">{isAr ? 'اليوم:' : "Today's Visits:"}</span>
                  <span className="font-mono font-bold text-[#fae8b4]">{todayCount} / {totalCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#b8ccb9]">{isAr ? 'الإجمالي:' : 'Invoiced:'}</span>
                  <span className="font-mono text-[#faf8f3]">{totalInvoiced.toLocaleString()} EGP</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-300">{isAr ? 'المحصل:' : 'Collected:'}</span>
                  <span className="font-mono font-semibold text-emerald-300">{totalCollected.toLocaleString()} EGP</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#284431]">
                  <span className="text-amber-300">{isAr ? 'المتبقي:' : 'Due Balance:'}</span>
                  <span className="font-mono font-bold text-amber-300">{totalPending.toLocaleString()} EGP</span>
                </div>
              </div>
            </aside>
          )}

          {/* Main Calendar Canvas */}
          <div className="flex-1 flex flex-col overflow-hidden bg-[#faf8f3] min-w-0">
            {/* Mobile Quick Search + Compact KPI Strip */}
            <div className="xl:hidden px-2.5 sm:px-3 py-2 bg-[#f3f1ea] border-b border-[#d5ddd5] flex items-center justify-between gap-2 text-[11px]">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-[#5b7561] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={isAr ? 'بحث بالمريض أو الهاتف...' : 'Search patient/phone...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-[#cfd9cf] rounded-lg text-xs text-[#142319] placeholder-[#6e8573] focus:outline-none focus:border-[#142319]"
                />
              </div>
              <span className="font-mono text-[#fae8b4] shrink-0 text-[10px] sm:text-[11px] px-2 py-1 rounded bg-[#142319] border border-[#d4af37]/30">
                {todayCount} {isAr ? 'اليوم' : 'today'} · {totalCollected.toLocaleString()} EGP
              </span>
            </div>

            {/* ===================================================== */}
            {/* VIEW 1: WEEK VIEW (FLEXIBLE AGENDA ON PHONE + FITTING 7-COL GRID) */}
            {/* ===================================================== */}
            {viewMode === 'week' && (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Mobile Week Strip + Agenda/Grid Mode Switcher */}
                <div className="md:hidden bg-[#f3f1ea] border-b border-[#d5ddd5] px-2 py-2 space-y-2 shrink-0">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="grid grid-cols-7 gap-1 flex-1 min-w-0">
                      {weekDays.map((d) => {
                        const ds = toDateStr(d);
                        const isToday = ds === todayStr;
                        const isActive = ds === toDateStr(activeDate);
                        const dayCount = filteredAppointments.filter((a) => a.date === ds).length;
                        return (
                          <button
                            key={ds}
                            onClick={() => setActiveDate(d)}
                            className={`py-1 rounded-lg flex flex-col items-center justify-center border transition-colors ${
                              isToday
                                ? 'bg-[#142319] text-[#fae8b4] border-[#d4af37] font-bold'
                                : isActive
                                ? 'bg-[#e3e8e0] text-[#142319] border-[#142319] font-bold'
                                : 'bg-[#faf8f3] text-[#142319] border-[#d5ddd5]'
                            }`}
                          >
                            <span className="text-[9px] uppercase leading-none opacity-80">
                              {d.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', { weekday: 'narrow' })}
                            </span>
                            <span className="text-xs font-bold mt-0.5 leading-none">{d.getDate()}</span>
                            <span
                              className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                                dayCount > 0
                                  ? isToday
                                    ? 'bg-[#d4af37]'
                                    : 'bg-[#142319]'
                                  : 'bg-transparent'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        onClick={() =>
                          setMobileWeekMode((m) => (m === 'agenda' ? 'grid' : 'agenda'))
                        }
                        className="px-2 py-1 rounded-md bg-[#142319] border border-[#d4af37]/40 text-[10px] font-semibold text-[#fae8b4]"
                      >
                        {mobileWeekMode === 'agenda'
                          ? isAr
                            ? 'شبكة'
                            : 'Grid'
                          : isAr
                          ? 'مرن'
                          : 'Cards'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Mobile Flexible Stacked Week Cards (Fits Phone 100%) */}
                {mobileWeekMode === 'agenda' && (
                  <div className="md:hidden flex-1 overflow-y-auto p-2.5 space-y-2.5 bg-[#faf8f3]">
                    {weekDays.map((d) => {
                      const ds = toDateStr(d);
                      const isToday = ds === todayStr;
                      const isActive = ds === toDateStr(activeDate);
                      const isFri = d.getDay() === 5;
                      const dayApts = filteredAppointments
                        .filter((a) => a.date === ds)
                        .sort(
                          (a, b) =>
                            parseTimeSlotMinutes(a.timeSlot, a.date) -
                            parseTimeSlotMinutes(b.timeSlot, b.date)
                        );

                      return (
                        <div
                          key={ds}
                          className={`rounded-xl border transition-colors overflow-hidden ${
                            isToday
                              ? 'border-[#142319] bg-white shadow-sm'
                              : isActive
                              ? 'border-[#142319]/45 bg-white'
                              : 'border-[#d5ddd5] bg-[#faf8f3]'
                          }`}
                        >
                          <div
                            className={`px-3 py-2 border-b flex items-center justify-between gap-2 ${
                              isToday
                                ? 'bg-[#142319] border-[#2b4935] text-[#faf8f3]'
                                : 'bg-[#eef1ec] border-[#d5ddd5] text-[#142319]'
                            }`}
                          >
                            <button
                              onClick={() => {
                                setActiveDate(d);
                                setViewMode('day');
                              }}
                              className="flex items-center gap-2 text-left min-w-0"
                            >
                              <span
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                  isToday
                                    ? 'bg-[#d4af37] text-[#142319]'
                                    : 'bg-[#142319] text-[#fae8b4]'
                                }`}
                              >
                                {d.getDate()}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">
                                  {d.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
                                    weekday: 'long',
                                    month: 'short',
                                    day: 'numeric',
                                  })}
                                </div>
                                <div className={`text-[10px] ${isToday ? 'text-[#cde0d0]' : 'text-[#526c59]'}`}>
                                  {isFri
                                    ? isAr
                                      ? 'إجازة العيادة'
                                      : 'Clinic Closed'
                                    : dayApts.length === 0
                                    ? isAr
                                      ? 'لا توجد حجوزات'
                                      : 'Open schedule'
                                    : `${dayApts.length} ${isAr ? 'حجز' : 'bookings'}`}
                                </div>
                              </div>
                            </button>

                            <button
                              onClick={() => openQuickCreate(ds, d.getDay() === 0 || d.getDay() === 3 || d.getDay() === 4 ? '02:00 PM' : '05:00 PM')}
                              className="px-2.5 py-1 rounded-lg bg-[#142319] hover:bg-[#1e3726] border border-[#d4af37]/40 text-[11px] font-semibold text-[#fae8b4] flex items-center gap-1 shrink-0"
                            >
                              <Plus className="w-3 h-3 text-[#d4af37]" />
                              <span>{isAr ? 'إضافة' : 'Add'}</span>
                            </button>
                          </div>

                          {dayApts.length > 0 && (
                            <div className="p-2 space-y-1.5 bg-white">
                              {dayApts.map((apt) => {
                                const colors = getEventColors(apt.status);
                                const remaining = Math.max(
                                  0,
                                  (apt.totalCost || 0) - (apt.paidAmount || 0)
                                );
                                return (
                                  <div
                                    key={apt.id}
                                    onClick={() => openEventDetails(apt)}
                                    className={`p-2.5 rounded-lg border cursor-pointer flex items-center justify-between gap-2 ${colors.card}`}
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-mono text-xs font-bold shrink-0">
                                          {apt.timeSlot}
                                        </span>
                                        <span className="font-bold text-xs truncate">
                                          {apt.patientName}
                                        </span>
                                      </div>
                                      <div className="text-[11px] opacity-85 truncate mt-0.5">
                                        {isAr ? apt.serviceNameAr : apt.serviceName} · {apt.patientPhone}
                                      </div>
                                    </div>

                                    <div className="text-right shrink-0">
                                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-black/15 block">
                                        {colors.label}
                                      </span>
                                      {remaining > 0 && (
                                        <span className="text-[10px] font-mono font-bold block mt-0.5">
                                          {remaining} EGP
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 7-Column Half-Hour Grid (Fits Phone Screen Width Cleanly + Full Desktop Grid) */}
                <div
                  ref={weekGridScrollRef}
                  className={`${
                    mobileWeekMode === 'grid' ? 'flex-1' : 'hidden md:block flex-1'
                  } overflow-y-auto overflow-x-hidden`}
                >
                  <div className="w-full">
                    {/* Sticky Day Columns Header */}
                    <div className="grid grid-cols-[70px_repeat(7,minmax(0,1fr))] sm:grid-cols-[106px_repeat(7,minmax(0,1fr))] sticky top-0 z-20 bg-[#142319] border-b border-[#2b4935]">
                      <div className="p-1 sm:p-2 text-[11px] sm:text-xs font-semibold text-[#fae8b4] flex items-end justify-center border-r border-[#2b4935]">
                        GMT+2
                      </div>
                      {weekDays.map((d) => {
                        const ds = toDateStr(d);
                        const isToday = ds === todayStr;
                        const dayCount = filteredAppointments.filter((a) => a.date === ds).length;
                        return (
                          <button
                            key={ds}
                            onClick={() => {
                              setActiveDate(d);
                              setViewMode('day');
                            }}
                            className="py-1.5 sm:py-2 px-0.5 sm:px-1 text-center border-r border-[#243d2c] bg-[#142319] hover:bg-[#1d3425] transition-colors min-w-0"
                          >
                            <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#b9ccb9] truncate">
                              {d.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', { weekday: 'short' })}
                            </div>
                            <div className="mt-1 flex items-center justify-center gap-0.5 sm:gap-1">
                              <span
                                className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold ${
                                  isToday
                                    ? 'bg-[#d4af37] text-[#142319]'
                                    : 'text-[#faf8f3]'
                                }`}
                              >
                                {d.getDate()}
                              </span>
                              {dayCount > 0 && (
                                <span className="hidden sm:inline text-[10px] font-mono text-[#d4af37]">({dayCount})</span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Half-Hour Time Grid Rows (All 24 Hours) */}
                    {HALF_HOUR_TIME_OPTIONS.map((slot) => {
                      const isHalfHour = slot.minutes % 60 === 30;
                      return (
                        <div
                          key={slot.minutes}
                          data-slot-minutes={slot.minutes}
                          className={`grid grid-cols-[70px_repeat(7,minmax(0,1fr))] sm:grid-cols-[106px_repeat(7,minmax(0,1fr))] min-h-[50px] ${
                            isHalfHour
                              ? 'border-b border-[#d9e0d9]'
                              : 'border-b border-dashed border-[#c9d3c9]'
                          }`}
                        >
                          {/* Time Gutter (Enlarged Font Size for Easy Reading) */}
                          <div
                            className={`px-1 sm:px-2.5 py-1.5 text-xs sm:text-[15px] font-mono text-right border-r border-[#cfd9cf] bg-[#f3f1ea] select-none flex items-start justify-end whitespace-nowrap ${
                              isHalfHour ? 'text-[#4e6754] font-medium' : 'text-[#142319] font-bold'
                            }`}
                          >
                            {formatSlotDisplay(slot.value, isAr)}
                          </div>

                          {/* 7 Day Cells */}
                          {weekDays.map((d) => {
                            const ds = toDateStr(d);
                            const slotApts = filteredAppointments.filter(
                              (a) => a.date === ds && parseTimeSlotMinutes(a.timeSlot, a.date) === slot.minutes
                            );

                            return (
                              <div
                                key={`${ds}-${slot.minutes}`}
                                onClick={() => openQuickCreate(ds, slot.value)}
                                className="p-0.5 sm:p-1 border-r border-[#dce3dc] cursor-pointer transition-colors group relative bg-[#faf8f3] hover:bg-[#eaf0e8] min-w-0"
                                title={
                                  isAr
                                    ? `انقر لإضافة موعد (${formatSlotDisplay(slot.value, true)})`
                                    : `Click to book ${ds} at ${slot.value}`
                                }
                              >
                                <div className="space-y-1">
                                  {slotApts.map((apt) => {
                                    const colors = getEventColors(apt.status);
                                    const remaining = Math.max(0, (apt.totalCost || 0) - (apt.paidAmount || 0));
                                    return (
                                      <div
                                        key={apt.id}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openEventDetails(apt);
                                        }}
                                        className={`p-1 sm:p-1.5 rounded-md border text-[9px] sm:text-[11px] leading-tight shadow-sm cursor-pointer transition-transform hover:scale-[1.02] overflow-hidden ${colors.card}`}
                                      >
                                        <div className="font-bold truncate">{apt.patientName}</div>
                                        <div className="hidden sm:block text-[10px] opacity-85 truncate">
                                          {apt.timeSlot} · {isAr ? apt.serviceNameAr : apt.serviceName}
                                        </div>
                                        <div className="hidden sm:flex text-[9px] font-mono opacity-80 justify-between mt-0.5">
                                          <span>{apt.patientPhone}</span>
                                          {remaining > 0 && (
                                            <span className="font-bold">{remaining} EGP</span>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ===================================================== */}
            {/* VIEW 2: DAY VIEW (OFF-WHITE + DARK GREEN TIME SLOTS) */}
            {/* ===================================================== */}
            {viewMode === 'day' && (
              <div ref={dayViewScrollRef} className="flex-1 overflow-auto p-2.5 sm:p-5 space-y-1.5 bg-[#faf8f3]">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#d5ddd5]">
                  <div className="min-w-0">
                    <h3 className="font-serif text-base sm:text-lg font-bold text-[#142319] truncate">
                      {activeDate.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-[#4a6351]">
                      {activeDate.getDay() === 5
                        ? isAr
                          ? 'الجمعة: إجازة العيادة الأسبوعية'
                          : 'Friday: Clinic Closed'
                        : activeDate.getDay() === 6 || activeDate.getDay() === 1 || activeDate.getDay() === 2
                        ? isAr
                          ? 'مواعيد العيادة اليوم: 5 م – 10 م (كل نصف ساعة)'
                          : 'Clinic Open Hours: 5:00 PM – 10:00 PM'
                        : isAr
                        ? 'مواعيد العيادة اليوم: 2 م – 8 م (كل نصف ساعة)'
                        : 'Clinic Open Hours: 2:00 PM – 8:00 PM'}
                    </p>
                  </div>
                  <button
                    onClick={() => openQuickCreate(toDateStr(activeDate), activeDate.getDay() === 0 || activeDate.getDay() === 3 || activeDate.getDay() === 4 ? '02:00 PM' : '05:00 PM')}
                    className="px-3 py-1.5 rounded-lg bg-[#142319] text-[#fae8b4] border border-[#d4af37]/40 text-xs font-bold flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>{isAr ? 'إضافة موعد' : 'Add Slot'}</span>
                  </button>
                </div>

                {HALF_HOUR_TIME_OPTIONS.map((slot) => {
                  const ds = toDateStr(activeDate);
                  const open = isClinicOpenSlot(activeDate, slot.minutes);
                  const isHalfHour = slot.minutes % 60 === 30;
                  const slotApts = filteredAppointments.filter(
                    (a) => a.date === ds && parseTimeSlotMinutes(a.timeSlot, a.date) === slot.minutes
                  );

                  return (
                    <div
                      key={slot.minutes}
                      data-slot-minutes={slot.minutes}
                      className={`flex items-stretch gap-2 sm:gap-3 rounded-xl border p-1.5 sm:p-2 transition-colors ${
                        open
                          ? isHalfHour
                            ? 'bg-[#f4f2eb] border-[#d5ddd5]'
                            : 'bg-white border-[#cfd9cf]'
                          : 'bg-[#ebe9e1] border-[#deddd5] opacity-85'
                      }`}
                    >
                      <div
                        className={`w-20 sm:w-24 shrink-0 font-mono text-xs sm:text-sm pt-1 whitespace-nowrap ${
                          isHalfHour ? 'text-[#556d5b] font-medium' : 'text-[#142319] font-bold'
                        }`}
                      >
                        {formatSlotDisplay(slot.value, isAr)}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        {slotApts.length === 0 ? (
                          <button
                            onClick={() => openQuickCreate(ds, slot.value)}
                            className="w-full py-1.5 px-2.5 sm:px-3 rounded-lg border border-dashed border-[#c5d1c6] hover:border-[#142319] text-left text-[11px] text-[#556d5b] hover:text-[#142319] transition-colors flex items-center justify-between gap-2"
                          >
                            <span className="truncate">
                              {open
                                ? isAr
                                  ? '+ متاح للحجز — اضغط لإضافة مريض'
                                  : '+ Available slot — tap to book'
                                : isAr
                                ? 'خارج ساعات العمل — اضغط للإضافة'
                                : 'Off-clinic hour — tap to add'}
                            </span>
                            <Plus className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        ) : (
                          slotApts.map((apt) => {
                            const colors = getEventColors(apt.status);
                            const total = apt.totalCost || 0;
                            const paid = apt.paidAmount || 0;
                            return (
                              <div
                                key={apt.id}
                                onClick={() => openEventDetails(apt)}
                                className={`p-2.5 sm:p-3 rounded-xl border cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${colors.card}`}
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                    <span className="font-mono text-[11px] font-bold text-[#d4af37]">
                                      {apt.referenceCode}
                                    </span>
                                    <span className="font-bold text-xs sm:text-sm truncate">{apt.patientName}</span>
                                    <span className="text-[11px] font-mono opacity-85">{apt.patientPhone}</span>
                                  </div>
                                  <div className="text-[11px] sm:text-xs opacity-90 mt-0.5 truncate">
                                    {apt.timeSlot} · {isAr ? apt.serviceNameAr : apt.serviceName}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                  <span className="font-mono text-[11px] px-2 py-1 rounded bg-black/15">
                                    {paid.toLocaleString()} / {total.toLocaleString()} EGP
                                  </span>
                                  <span className="text-[10px] sm:text-[11px] font-semibold px-2 py-1 rounded bg-black/15">
                                    {colors.label}
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ===================================================== */}
            {/* VIEW 3: MONTH VIEW (FITS PHONE WIDTH + SELECTED DAY LIST) */}
            {/* ===================================================== */}
            {viewMode === 'month' && (
              <div className="flex-1 flex flex-col overflow-hidden bg-[#faf8f3]">
                <div className="grid grid-cols-7 bg-[#142319] border-b border-[#2b4935] text-center text-[10px] sm:text-[11px] uppercase tracking-wider text-[#fae8b4] font-semibold py-2 shrink-0">
                  {['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => (
                    <div key={d}>
                      <span className="sm:hidden">{d.slice(0, 2)}</span>
                      <span className="hidden sm:inline">{d}</span>
                    </div>
                  ))}
                </div>
                <div className="sm:flex-1 grid grid-cols-7 sm:auto-rows-fr w-full overflow-y-auto">
                  {mainMonthDays.map((dayDate) => {
                    const ds = toDateStr(dayDate);
                    const inMonth = dayDate.getMonth() === activeDate.getMonth();
                    const isToday = ds === todayStr;
                    const isSelected = ds === toDateStr(activeDate);
                    const dayApts = filteredAppointments.filter((a) => a.date === ds);

                    return (
                      <div
                        key={ds}
                        onClick={() => {
                          setActiveDate(dayDate);
                          if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                            openQuickCreate(ds, '05:00 PM');
                          }
                        }}
                        className={`min-h-[50px] sm:min-h-[100px] p-1 sm:p-1.5 border-r border-b border-[#dce3dc] cursor-pointer transition-colors bg-[#faf8f3] hover:bg-[#eaf0e8] ${
                          isSelected ? 'ring-2 ring-inset ring-[#142319] bg-[#edf2ec]' : ''
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-0.5 mb-0.5 sm:mb-1">
                          <span
                            className={`w-6 h-6 rounded-full text-[11px] sm:text-xs font-bold flex items-center justify-center ${
                              isToday
                                ? 'bg-[#142319] text-[#fae8b4] ring-1 ring-[#d4af37]'
                                : inMonth
                                ? 'text-[#142319]'
                                : 'text-[#8ea193]'
                            }`}
                          >
                            {dayDate.getDate()}
                          </span>
                          {dayDate.getDay() === 5 && (
                            <span className="hidden sm:inline text-[9px] text-[#6d8573] uppercase font-medium">Off</span>
                          )}
                          {/* Mobile compact badge showing bookings count */}
                          {dayApts.length > 0 && (
                            <span className="sm:hidden px-1.5 py-0.2 rounded-full bg-[#142319] text-[#fae8b4] font-mono text-[9px] font-bold">
                              {dayApts.length}
                            </span>
                          )}
                        </div>

                        {/* Desktop Month Event Chips */}
                        <div className="hidden sm:block space-y-1">
                          {dayApts.slice(0, 3).map((apt) => {
                            const colors = getEventColors(apt.status);
                            return (
                              <div
                                key={apt.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEventDetails(apt);
                                }}
                                className={`px-1.5 py-0.5 rounded text-[10px] truncate border ${colors.card}`}
                              >
                                <span className="font-mono font-semibold">{apt.timeSlot.replace(':00 ', '')}</span>{' '}
                                <span className="font-semibold">{apt.patientName}</span>
                              </div>
                            );
                          })}
                          {dayApts.length > 3 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveDate(dayDate);
                                setViewMode('day');
                              }}
                              className="text-[10px] text-[#142319] hover:underline font-bold px-1"
                            >
                              +{dayApts.length - 3} {isAr ? 'مواعيد أخرى' : 'more'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mobile Selected-Day Agenda Drawer beneath Month Grid */}
                <div className="sm:hidden flex-1 min-h-[140px] overflow-y-auto border-t border-[#cfd9cf] bg-[#f3f1ea] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-xs font-bold text-[#142319]">
                      {activeDate.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <button
                      onClick={() => openQuickCreate(toDateStr(activeDate), '05:00 PM')}
                      className="px-2.5 py-1 rounded-lg bg-[#142319] text-[#fae8b4] border border-[#d4af37]/40 text-[11px] font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3 text-[#d4af37]" />
                      <span>{isAr ? 'حجز بهذا اليوم' : 'Book Day'}</span>
                    </button>
                  </div>

                  {(() => {
                    const selectedDs = toDateStr(activeDate);
                    const selectedDayApts = filteredAppointments.filter((a) => a.date === selectedDs);
                    if (selectedDayApts.length === 0) {
                      return (
                        <p className="text-[11px] text-[#556d5b] py-2">
                          {isAr ? 'لا توجد حجوزات في هذا اليوم' : 'No bookings on this date.'}
                        </p>
                      );
                    }
                    return selectedDayApts.map((apt) => {
                      const colors = getEventColors(apt.status);
                      return (
                        <div
                          key={apt.id}
                          onClick={() => openEventDetails(apt)}
                          className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${colors.card}`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">
                              {apt.timeSlot} · {apt.patientName}
                            </div>
                            <div className="text-[11px] opacity-85 truncate">
                              {isAr ? apt.serviceNameAr : apt.serviceName}
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-black/15 shrink-0">
                            {colors.label}
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            )}

            {/* ===================================================== */}
            {/* VIEW 4: LIST / AGENDA & FINANCIAL TABLE (OFF-WHITE + DARK GREEN) */}
            {/* ===================================================== */}
            {viewMode === 'list' && (
              <div className="flex-1 overflow-auto p-2.5 sm:p-4 bg-[#faf8f3]">
                {filteredAppointments.length === 0 ? (
                  <div className="p-12 text-center text-[#556d5b]">
                    <Users className="w-8 h-8 text-[#142319]/40 mx-auto mb-2" />
                    <p className="text-xs font-medium">
                      {isAr ? 'لا توجد مواعيد مطابقة للبحث' : 'No appointments matching search criteria'}
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Mobile Card List (Fits Phone Width Cleanly) */}
                    <div className="md:hidden space-y-2.5">
                      {filteredAppointments.map((apt) => {
                        const total = apt.totalCost || 0;
                        const paid = apt.paidAmount || 0;
                        const remaining = Math.max(0, total - paid);
                        return (
                          <div
                            key={apt.id}
                            onClick={() => openEventDetails(apt)}
                            className="p-3 rounded-xl bg-white border border-[#d5ddd5] shadow-xs space-y-2 text-xs text-[#142319]"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="font-mono text-[10px] font-bold text-[#9a7612]">
                                  {apt.referenceCode}
                                </span>
                                <div className="font-bold text-sm text-[#142319] truncate">
                                  {apt.patientName}
                                </div>
                                <div className="text-[11px] text-[#556d5b] font-mono">
                                  {apt.patientPhone}
                                </div>
                              </div>

                              <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                                <select
                                  value={apt.status}
                                  onChange={(e) =>
                                    onUpdateStatus(apt.id, e.target.value as AppointmentStatus)
                                  }
                                  className="text-[11px] py-1 px-2 rounded-lg bg-[#142319] border border-[#d4af37]/40 text-[#fae8b4]"
                                >
                                  <option value="confirmed">{isAr ? 'مؤكد' : 'Confirmed'}</option>
                                  <option value="in-clinic">{isAr ? 'بالاستراحة' : 'In Clinic'}</option>
                                  <option value="in-chair">{isAr ? 'بالكرسي' : 'In Chair'}</option>
                                  <option value="completed">{isAr ? 'مكتمل' : 'Completed'}</option>
                                  <option value="cancelled">{isAr ? 'ملغي' : 'Cancelled'}</option>
                                </select>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1.5 border-t border-[#e5eae4]">
                              <span className="text-[#284230] truncate max-w-[55%]">
                                {isAr ? apt.serviceNameAr : apt.serviceName}
                              </span>
                              <span className="font-mono font-bold text-[#142319]">
                                {apt.date} · {apt.timeSlot}
                              </span>
                            </div>

                            <div
                              className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#e5eae4]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="font-mono text-[11px]">
                                <span className="text-emerald-700 font-bold">{paid.toLocaleString()}</span> /{' '}
                                <span className="text-[#142319] font-bold">{total.toLocaleString()} EGP</span>
                                {remaining > 0 && (
                                  <span className="ml-1.5 text-[10px] text-amber-700 font-semibold">
                                    (Due {remaining.toLocaleString()})
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setEditingCostApt(apt);
                                    setEditTotalCost(total);
                                    setEditPaidAmount(paid);
                                  }}
                                  className="p-1.5 rounded-lg bg-[#142319] text-[#fae8b4]"
                                  title="Edit Cost"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <a
                                  href={`tel:${apt.patientPhone}`}
                                  className="p-1.5 rounded-lg bg-[#142319] text-[#fae8b4]"
                                  title="Call"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                </a>
                                <button
                                  onClick={() => onDeleteAppointment(apt.id)}
                                  className="p-1.5 rounded-lg bg-rose-100 text-rose-700"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Table View */}
                    <div className="hidden md:block border border-[#d5ddd5] rounded-2xl overflow-x-auto bg-white shadow-xs">
                      <table className="w-full text-left text-xs text-[#142319]">
                        <thead className="bg-[#142319] border-b border-[#2b4935] text-[11px] uppercase tracking-wider text-[#fae8b4]">
                          <tr>
                            <th className="py-3 px-3">{isAr ? 'الكود' : 'Ref'}</th>
                            <th className="py-3 px-3">{isAr ? 'المريض' : 'Patient'}</th>
                            <th className="py-3 px-3">{isAr ? 'الخدمة' : 'Service'}</th>
                            <th className="py-3 px-3">{isAr ? 'الموعد' : 'Schedule'}</th>
                            <th className="py-3 px-3">{isAr ? 'الحساب' : 'Cost & Paid'}</th>
                            <th className="py-3 px-3">{isAr ? 'الحالة' : 'Status'}</th>
                            <th className="py-3 px-3 text-right">{isAr ? 'إجراءات' : 'Actions'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e5eae4]">
                          {filteredAppointments.map((apt) => {
                            const total = apt.totalCost || 0;
                            const paid = apt.paidAmount || 0;
                            const remaining = Math.max(0, total - paid);
                            return (
                              <tr
                                key={apt.id}
                                onClick={() => openEventDetails(apt)}
                                className="hover:bg-[#f3f5f1] cursor-pointer transition-colors"
                              >
                                <td className="py-3 px-3 font-mono font-semibold text-[#9a7612] whitespace-nowrap">
                                  {apt.referenceCode}
                                </td>
                                <td className="py-3 px-3">
                                  <div className="font-semibold text-[#142319]">{apt.patientName}</div>
                                  <div className="text-[11px] text-[#556d5b] font-mono">{apt.patientPhone}</div>
                                </td>
                                <td className="py-3 px-3 max-w-[160px] truncate text-[#284230]">
                                  {isAr ? apt.serviceNameAr : apt.serviceName}
                                </td>
                                <td className="py-3 px-3 whitespace-nowrap font-mono text-xs">
                                  <div className="text-[#142319]">{apt.date}</div>
                                  <div className="text-[#142319] font-bold">{apt.timeSlot}</div>
                                </td>
                                <td className="py-3 px-3 whitespace-nowrap font-mono">
                                  <span className="text-emerald-700 font-bold">{paid.toLocaleString()}</span> /{' '}
                                  <span className="text-[#142319] font-bold">{total.toLocaleString()} EGP</span>
                                  {remaining > 0 && (
                                    <div className="text-[10px] text-amber-700 font-semibold">Due: {remaining.toLocaleString()}</div>
                                  )}
                                </td>
                                <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                                  <select
                                    value={apt.status}
                                    onChange={(e) => onUpdateStatus(apt.id, e.target.value as AppointmentStatus)}
                                    className="text-xs py-1 px-2 rounded bg-[#142319] border border-[#d4af37]/40 text-[#fae8b4]"
                                  >
                                    <option value="confirmed">{isAr ? 'مؤكد' : 'Confirmed'}</option>
                                    <option value="in-clinic">{isAr ? 'بالاستراحة' : 'In Clinic'}</option>
                                    <option value="in-chair">{isAr ? 'بالكرسي' : 'In Chair'}</option>
                                    <option value="completed">{isAr ? 'مكتمل' : 'Completed'}</option>
                                    <option value="cancelled">{isAr ? 'ملغي' : 'Cancelled'}</option>
                                  </select>
                                </td>
                                <td
                                  className="py-3 px-3 text-right whitespace-nowrap"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      onClick={() => {
                                        setEditingCostApt(apt);
                                        setEditTotalCost(total);
                                        setEditPaidAmount(paid);
                                      }}
                                      className="p-1.5 rounded bg-[#142319] text-[#fae8b4]"
                                      title="Edit Cost"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <a
                                      href={`tel:${apt.patientPhone}`}
                                      className="p-1.5 rounded bg-[#142319] text-[#fae8b4]"
                                      title="Call"
                                    >
                                      <Phone className="w-3.5 h-3.5" />
                                    </a>
                                    <button
                                      onClick={() => onDeleteAppointment(apt.id)}
                                      className="p-1.5 rounded bg-rose-100 text-rose-700"
                                      title="Delete"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* EVENT DETAIL POPOVER MODAL (Google Calendar Event Card) */}
        {/* ========================================================= */}
        {selectedEvent && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={() => setSelectedEvent(null)}
          >
            <div
              className="bg-[#faf8f3] border border-[#142319]/25 rounded-2xl p-4 sm:p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-2xl space-y-4 text-xs text-[#142319]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#d5ddd5] pb-3">
                <div className="flex-1 space-y-2">
                  <span className="font-mono text-[11px] font-bold text-[#9a7612]">
                    {selectedEvent.referenceCode}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={editPatientName}
                      onChange={(e) => {
                        setEditPatientName(e.target.value);
                        setEventSavedNotice(false);
                      }}
                      placeholder={isAr ? 'اسم المريض' : 'Patient Name'}
                      className="px-2.5 py-1.5 bg-white border border-[#cfd9cf] rounded-lg text-sm font-semibold text-[#142319] focus:outline-none focus:border-[#142319]"
                    />
                    <input
                      type="text"
                      value={editPatientPhone}
                      onChange={(e) => {
                        setEditPatientPhone(e.target.value);
                        setEventSavedNotice(false);
                      }}
                      placeholder={isAr ? 'رقم الهاتف' : 'Phone'}
                      className="px-2.5 py-1.5 bg-white border border-[#cfd9cf] rounded-lg text-xs font-mono text-[#142319] focus:outline-none focus:border-[#142319]"
                    />
                  </div>
                </div>
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="p-1.5 rounded-lg bg-[#e5e8e1] text-[#142319] hover:bg-[#d5ddd5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[#4a6351] font-semibold mb-1">
                    {isAr ? 'الخدمة العلاجية:' : 'Treatment Service:'}
                  </label>
                  <select
                    value={editServiceId}
                    onChange={(e) => {
                      setEditServiceId(e.target.value);
                      setEventSavedNotice(false);
                    }}
                    className="w-full px-2.5 py-1.5 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] font-medium focus:outline-none focus:border-[#142319]"
                  >
                    {CLINICAL_SERVICES.map((serv) => (
                      <option key={serv.id} value={serv.id}>
                        {isAr ? serv.titleAr : serv.title}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedEvent.preferredDay && (
                  <div>
                    <span className="text-[#4a6351]">{isAr ? 'اليوم المفضل للمريض: ' : 'Patient Preference: '}</span>
                    <span className="text-[#142319] font-semibold">{selectedEvent.preferredDay}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[#4a6351] font-semibold mb-1">{isAr ? 'ملاحظات الطبيب:' : 'Clinical Notes:'}</label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => {
                      setEditNotes(e.target.value);
                      setEventSavedNotice(false);
                    }}
                    placeholder={isAr ? 'أضف ملاحظات الحالة...' : 'Add case or patient notes...'}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#cfd9cf] focus:border-[#142319] text-[#142319] focus:outline-none resize-none"
                  />
                </div>
              </div>

              {/* Reschedule Date & Time */}
              <div className="p-3 rounded-xl bg-[#f3f1ea] border border-[#d5ddd5] space-y-2">
                <span className="font-bold text-[#142319] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#142319]" />
                  <span>{isAr ? 'تاريخ ووقت الموعد:' : 'Date & Time Slot:'}</span>
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={rescheduleDate}
                    onChange={(e) => {
                      setRescheduleDate(e.target.value);
                      setEventSavedNotice(false);
                    }}
                    className="px-2.5 py-1.5 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] font-mono"
                  />
                  <select
                    value={rescheduleTime}
                    onChange={(e) => {
                      setRescheduleTime(e.target.value);
                      setEventSavedNotice(false);
                    }}
                    dir="ltr"
                    className="px-2.5 py-1.5 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] font-mono focus:outline-none focus:border-[#142319]"
                  >
                    {!HALF_HOUR_TIME_OPTIONS.some((o) => o.value === rescheduleTime) && rescheduleTime && (
                      <option value={rescheduleTime}>{formatSlotDisplay(rescheduleTime, isAr)}</option>
                    )}
                    {HALF_HOUR_TIME_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {formatSlotDisplay(opt.value, isAr)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Unified Save Button for Patient Details, Notes, Date & Time */}
              {(editPatientName.trim() !== selectedEvent.patientName ||
                editPatientPhone.trim() !== selectedEvent.patientPhone ||
                editServiceId !== selectedEvent.serviceId ||
                editNotes.trim() !== (selectedEvent.notes || '').trim() ||
                rescheduleDate !== selectedEvent.date ||
                rescheduleTime !== selectedEvent.timeSlot ||
                eventSavedNotice) && (
                <button
                  type="button"
                  onClick={() => handleSaveSelectedEventChanges()}
                  className={`w-full py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    eventSavedNotice
                      ? 'bg-emerald-700 text-white'
                      : 'bg-[#142319] hover:bg-[#1d3425] text-[#fae8b4] border border-[#d4af37]/40'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {eventSavedNotice
                      ? isAr
                        ? 'تم حفظ التعديلات على التقويم ✓'
                        : 'Saved to Calendar ✓'
                      : isAr
                      ? 'حفظ تعديلات المريض'
                      : 'Save Patient Changes'}
                  </span>
                </button>
              )}

              {/* Status & Patient Cost */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[#4a6351] font-semibold mb-1">{isAr ? 'الحالة:' : 'Status:'}</label>
                  <select
                    value={selectedEvent.status}
                    onChange={(e) => {
                      const st = e.target.value as AppointmentStatus;
                      if (onUpdateAppointment) {
                        handleSaveSelectedEventChanges({ status: st });
                      } else {
                        onUpdateStatus(selectedEvent.id, st);
                        setSelectedEvent({ ...selectedEvent, status: st });
                      }
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#142319] border border-[#d4af37]/40 text-[#fae8b4] font-semibold"
                  >
                    <option value="confirmed">{isAr ? 'مؤكد' : 'Confirmed'}</option>
                    <option value="in-clinic">{isAr ? 'بالاستراحة' : 'In Clinic'}</option>
                    <option value="in-chair">{isAr ? 'بالكرسي' : 'In Chair'}</option>
                    <option value="completed">{isAr ? 'مكتمل' : 'Completed'}</option>
                    <option value="cancelled">{isAr ? 'ملغي' : 'Cancelled'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#4a6351] font-semibold mb-1">{isAr ? 'التكلفة والمدفوع:' : 'Patient Billing:'}</label>
                  <button
                    onClick={() => {
                      setEditingCostApt(selectedEvent);
                      setEditTotalCost(selectedEvent.totalCost || 0);
                      setEditPaidAmount(selectedEvent.paidAmount || 0);
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#142319] border border-[#d4af37]/40 text-[#fae8b4] font-mono font-bold flex items-center justify-between"
                  >
                    <span>
                      {(selectedEvent.paidAmount || 0).toLocaleString()} /{' '}
                      {(selectedEvent.totalCost || 0).toLocaleString()}
                    </span>
                    <Edit3 className="w-3.5 h-3.5 text-[#d4af37]" />
                  </button>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-[#d5ddd5] gap-2">
                <div className="flex items-center gap-2">
                  <a
                    href={`https://wa.me/${selectedEvent.patientPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                      isAr
                        ? `مرحباً ${selectedEvent.patientName}، نؤكد موعدك في عيادة د. ماريو أيوب يوم ${selectedEvent.date} الساعة ${selectedEvent.timeSlot}.`
                        : `Hello ${selectedEvent.patientName}, confirming your visit at Dr. Mario Ayoub Clinic on ${selectedEvent.date} at ${selectedEvent.timeSlot}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-lg bg-[#25D366] text-[#0a120c] font-bold flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={`tel:${selectedEvent.patientPhone}`}
                    className="px-3 py-2 rounded-lg bg-[#142319] border border-[#d4af37]/35 text-[#fae8b4] font-semibold flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>{isAr ? 'اتصال' : 'Call'}</span>
                  </a>
                </div>

                <button
                  onClick={() => {
                    onDeleteAppointment(selectedEvent.id);
                    setSelectedEvent(null);
                  }}
                  className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700"
                  title="Delete appointment"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* EDIT PATIENT COST SUB-DIALOG */}
        {/* ========================================================= */}
        {editingCostApt && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setEditingCostApt(null)}
          >
            <div
              className="bg-[#faf8f3] border border-[#142319]/25 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-[#142319]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#d5ddd5]">
                <h3 className="font-serif text-lg font-semibold text-[#142319] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#142319]" />
                  <span>{isAr ? 'تعديل حساب المريض' : 'Edit Patient Cost & Billing'}</span>
                </h3>
                <button
                  onClick={() => setEditingCostApt(null)}
                  className="p-1 text-[#4a6351] hover:text-[#142319]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs text-[#4a6351]">
                <p>
                  <strong className="text-[#142319]">{isAr ? 'المريض: ' : 'Patient: '}</strong>
                  {editingCostApt.patientName} ({editingCostApt.referenceCode})
                </p>
              </div>

              <form onSubmit={handleSaveCost} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[#142319] mb-1 font-semibold">
                    {isAr ? 'إجمالي تكلفة العلاج (ج.م):' : 'Total Treatment Cost (EGP):'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    required
                    value={editTotalCost}
                    onChange={(e) => setEditTotalCost(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] font-mono focus:outline-none focus:border-[#142319]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingCostApt(null)}
                    className="px-3 py-1.5 text-xs text-[#4a6351] hover:text-[#142319]"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold uppercase tracking-wider bg-[#142319] text-[#fae8b4] border border-[#d4af37]/40 rounded-lg shadow-sm"
                  >
                    {isAr ? 'حفظ الحساب' : 'Save Billing'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* QUICK CREATE APPOINTMENT MODAL */}
        {/* ========================================================= */}
        {showAddModal && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setShowAddModal(false)}
          >
            <div
              className="bg-[#faf8f3] border border-[#142319]/25 rounded-2xl p-4 sm:p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-2xl space-y-3.5 text-[#142319]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#d5ddd5]">
                <h3 className="font-serif text-lg font-semibold text-[#142319]">
                  {isAr ? 'إضافة موعد بالتقويم' : 'Add Calendar Appointment'}
                </h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 text-[#4a6351] hover:text-[#142319]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateWalkIn} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[#284230] mb-1 font-semibold">
                    {isAr ? 'اسم المريض بالكامل *' : 'Patient Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newPatientName}
                    onChange={(e) => setNewPatientName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] focus:outline-none focus:border-[#142319]"
                  />
                </div>

                <div>
                  <label className="block text-[#284230] mb-1 font-semibold">
                    {isAr ? 'رقم الهاتف *' : 'Phone Number *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={newPatientPhone}
                    onChange={(e) => setNewPatientPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] focus:outline-none focus:border-[#142319]"
                  />
                </div>

                <div>
                  <label className="block text-[#284230] mb-1 font-semibold">
                    {isAr ? 'الخدمة أو العلاج المطلوب' : 'Clinical Service'}
                  </label>
                  <select
                    value={newServiceId}
                    onChange={(e) => setNewServiceId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] focus:outline-none focus:border-[#142319]"
                  >
                    {CLINICAL_SERVICES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {isAr ? s.titleAr : s.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[#284230] mb-1 font-semibold">
                      {isAr ? 'التاريخ' : 'Date'}
                    </label>
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] focus:outline-none focus:border-[#142319]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#284230] mb-1 font-semibold">
                      {isAr ? 'الوقت' : 'Time'}
                    </label>
                    <select
                      value={newTimeSlot}
                      onChange={(e) => setNewTimeSlot(e.target.value)}
                      dir="ltr"
                      className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] focus:outline-none focus:border-[#142319] font-mono"
                    >
                      {!HALF_HOUR_TIME_OPTIONS.some((o) => o.value === newTimeSlot) && newTimeSlot && (
                        <option value={newTimeSlot}>{formatSlotDisplay(newTimeSlot, isAr)}</option>
                      )}
                      {HALF_HOUR_TIME_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {formatSlotDisplay(opt.value, isAr)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[#284230] mb-1 font-semibold">
                      {isAr ? 'التكلفة (ج.م):' : 'Total Cost (EGP):'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newTotalCost}
                      onChange={(e) => setNewTotalCost(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] font-mono focus:outline-none focus:border-[#142319]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#284230] mb-1 font-semibold">
                      {isAr ? 'المدفوع (ج.م):' : 'Paid Today (EGP):'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newPaidAmount}
                      onChange={(e) => setNewPaidAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] font-mono focus:outline-none focus:border-[#142319]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[#284230] mb-1 font-semibold">
                    {isAr ? 'ملاحظات' : 'Clinical Notes'}
                  </label>
                  <input
                    type="text"
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder={isAr ? 'ملاحظات دكتور ماريو...' : 'Specific notes...'}
                    className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] focus:outline-none focus:border-[#142319]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-3 py-1.5 text-xs text-[#4a6351] hover:text-[#142319]"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold uppercase tracking-wider bg-[#142319] text-[#fae8b4] border border-[#d4af37]/40 rounded-lg shadow-sm"
                  >
                    {isAr ? 'حفظ وتثبيت' : 'Save to Calendar'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TEAM EMAIL & PASSWORD ASSIGNMENT SETTINGS MODAL */}
        {/* ========================================================= */}
        {showTeamSettings && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setShowTeamSettings(false)}
          >
            <div
              className="bg-[#faf8f3] border border-[#142319]/25 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 text-xs text-[#142319]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#d5ddd5]">
                <h3 className="font-serif text-lg font-semibold text-[#142319] flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#142319]" />
                  <span>{isAr ? 'تعيين بريد وكلمة مرور الفريق' : 'Assign Team Email & Password'}</span>
                </h3>
                <button
                  onClick={() => setShowTeamSettings(false)}
                  className="p-1 text-[#4a6351] hover:text-[#142319]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 rounded-xl bg-[#142319] border border-[#d4af37]/35 text-[#e8f0e9] leading-relaxed">
                {isAr
                  ? 'التحقق الثنائي عبر تسجيل الدخول بحساب Google مفعّل ومقيد بالبريد الإلكتروني المعتمد فقط.'
                  : 'Google Sign-In 2-Step Verification is active and restricted strictly to the authorized clinic email.'}
              </div>

              <form onSubmit={handleSaveTeamCredentials} className="space-y-3">
                <div>
                  <label className="block text-[#142319] mb-1 font-semibold">
                    {isAr ? 'البريد الإلكتروني المسموح للفريق (مفصول بفاصلة):' : 'Authorized Team Emails (comma-separated):'}
                  </label>
                  <input
                    type="text"
                    required
                    value={teamEmailsInput}
                    onChange={(e) => setTeamEmailsInput(e.target.value)}
                    placeholder="drmario@clinic.com, reception@clinic.com"
                    className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] focus:outline-none focus:border-[#142319]"
                  />
                </div>

                <div>
                  <label className="block text-[#142319] mb-1 font-semibold">
                    {isAr ? 'كلمة المرور الجديدة (اتركها فارغة للإبقاء على الحالية):' : 'Assign New Team Password (leave blank to keep current):'}
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    value={teamNewPassword}
                    onChange={(e) => setTeamNewPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3 py-2 bg-white border border-[#cfd9cf] rounded-lg text-[#142319] focus:outline-none focus:border-[#142319]"
                  />
                </div>

                {teamSaveStatus && (
                  <p className="text-emerald-700 font-semibold">{teamSaveStatus}</p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowTeamSettings(false)}
                    className="px-3 py-1.5 text-[#4a6351] hover:text-[#142319]"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 font-semibold uppercase tracking-wider bg-[#142319] text-[#fae8b4] border border-[#d4af37]/40 rounded-lg"
                  >
                    {isAr ? 'حفظ الإعدادات' : 'Save Access Rules'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
