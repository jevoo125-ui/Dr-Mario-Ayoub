/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Language, Appointment, AppointmentStatus, PaymentStatus, ServiceItem, ClinicalCase } from './types';
import { INITIAL_APPOINTMENTS, CLINIC_INFO } from './data/clinicData';
import { MotionConfig } from 'motion/react';
import { GoldDustCanvas } from './components/GoldDustCanvas';
import { ClickMotionEffects } from './components/ClickMotionEffects';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { DrMarioSpotlight } from './components/DrMarioSpotlight';
import { LocationContact } from './components/LocationContact';
import { ServicesSection } from './components/ServicesSection';
import { BeforeAfterSlider } from './components/BeforeAfterSlider';
import { PatientReviewsSection } from './components/PatientReviewsSection';
import { Footer } from './components/Footer';
import { ToothLoader } from './components/ToothLoader';
import { ClinicPortalLoginModal } from './components/ClinicPortalLoginModal';
import { Calendar, PhoneCall } from 'lucide-react';

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.984-4.344-5.141-4.547-.141-.203-1.219-1.625-1.219-3.109 0-1.484.766-2.203 1.047-2.516.281-.313.609-.391.813-.391.203 0 .406 0 .578.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.109.203-.156.328-.313.5-.156.172-.328.391-.469.516-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.5.125.688-.094.188-.219.797-.938 1.016-1.266.219-.328.438-.266.734-.156.297.109 1.891.891 2.219 1.047.328.156.547.234.625.375.078.141.078.813-.172 1.516z" />
  </svg>
);

function lazyWithRetry<T extends React.ComponentType<any>>(
  loader: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      const mod = await loader();
      try {
        sessionStorage.removeItem('dr_mario_chunk_retry');
      } catch {
        // Ignore storage errors
      }
      return mod;
    } catch (firstErr) {
      await new Promise((resolve) => window.setTimeout(resolve, 400));
      try {
        return await loader();
      } catch (secondErr) {
        try {
          const alreadyRetried = sessionStorage.getItem('dr_mario_chunk_retry') === '1';
          if (!alreadyRetried) {
            sessionStorage.setItem('dr_mario_chunk_retry', '1');
            window.location.reload();
          }
        } catch {
          // Ignore storage errors
        }
        throw secondErr || firstErr;
      }
    }
  });
}

class ModalErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset?: () => void; lang: Language },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onReset?: () => void; lang: Language }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      const isAr = this.props.lang === 'ar';
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-2xl bg-[#1a2d20] border border-[#d4af37]/40 p-6 text-center space-y-4">
            <p className="text-sm text-[#f5f8f5]">
              {isAr
                ? 'تم تحديث الصفحة أو إعادة تشغيل الخادم. أعد المحاولة لفتح النافذة.'
                : 'A connection refresh is needed to load this window.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onReset?.();
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#142319] border border-[#d4af37]/40 text-[#fae8b4]"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#0a120c]"
              >
                {isAr ? 'تحديث الصفحة' : 'Reload'}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Only code-split heavy modals so landing page loads in one fast round-trip
const BookingModal = lazyWithRetry(() =>
  import('./components/BookingModal').then((m) => ({ default: m.BookingModal }))
);
const ClinicManagementPortal = lazyWithRetry(() =>
  import('./components/ClinicManagementPortal').then((m) => ({ default: m.ClinicManagementPortal }))
);

export default function App() {
  const [lang, setLang] = useState<Language>('ar');
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [portalModalOpen, setPortalModalOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [teamToken, setTeamToken] = useState<string | null>(null);
  const [currentTeamEmail, setCurrentTeamEmail] = useState<string | null>(null);
  const [isTeamAuthenticated, setIsTeamAuthenticated] = useState<boolean>(false);

  const [preSelectedServiceId, setPreSelectedServiceId] = useState<string | undefined>(undefined);
  const [bookingNotes, setBookingNotes] = useState<string>('');

  // Dismiss the instant 0ms HTML tooth preloader immediately on mount (zero artificial stall on phones)
  useEffect(() => {
    const preloader = document.getElementById('tooth-preloader');
    if (!preloader) return;
    const elapsed = typeof performance !== 'undefined' ? performance.now() : 300;
    const remaining = Math.max(0, 280 - elapsed);
    const hideTimer = window.setTimeout(() => {
      preloader.classList.add('is-done');
      window.setTimeout(() => {
        preloader.remove();
      }, 280);
    }, remaining);
    return () => window.clearTimeout(hideTimer);
  }, []);

  // Automatically pick up newly deployed website versions without manual browser cache clearing
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    let checking = false;

    const checkForUpdates = async () => {
      if (checking || document.visibilityState === 'hidden') return;
      checking = true;
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { version?: string };
        const latestVersion = typeof data?.version === 'string' ? data.version.trim() : '';
        if (!latestVersion || latestVersion === __APP_VERSION__) return;

        const alreadyReloaded = sessionStorage.getItem('dr_mario_reloaded_version');
        if (alreadyReloaded === latestVersion) return;
        sessionStorage.setItem('dr_mario_reloaded_version', latestVersion);
        window.location.reload();
      } catch {
        // Ignore network errors while offline
      } finally {
        checking = false;
      }
    };

    const initialTimer = window.setTimeout(checkForUpdates, 1500);
    const intervalId = window.setInterval(checkForUpdates, 120000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdates();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
    };
  }, []);

  const APPOINTMENTS_STORAGE_KEY = 'dr_mario_clinic_appointments';
  const DELETED_IDS_STORAGE_KEY = 'dr_mario_deleted_appointment_ids';
  const DIRTY_IDS_STORAGE_KEY = 'dr_mario_dirty_appointment_ids';
  const SYNCED_IDS_STORAGE_KEY = 'dr_mario_synced_appointment_ids';

  const readStoredIdList = (key: string): string[] => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  };

  const writeStoredIdList = (key: string, ids: string[]) => {
    try {
      localStorage.setItem(key, JSON.stringify(Array.from(new Set(ids))));
    } catch {
      // Ignore storage errors
    }
  };

  const markIdDirty = (id: string) => {
    const dirty = readStoredIdList(DIRTY_IDS_STORAGE_KEY);
    if (!dirty.includes(id)) {
      writeStoredIdList(DIRTY_IDS_STORAGE_KEY, [...dirty, id]);
    }
    const deleted = readStoredIdList(DELETED_IDS_STORAGE_KEY).filter((d) => d !== id);
    writeStoredIdList(DELETED_IDS_STORAGE_KEY, deleted);
  };

  const clearIdDirty = (id: string) => {
    const dirty = readStoredIdList(DIRTY_IDS_STORAGE_KEY).filter((d) => d !== id);
    writeStoredIdList(DIRTY_IDS_STORAGE_KEY, dirty);
  };

  // Persistent Appointments connected to Clinic Management & Patient Costs
  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    const deletedSet = new Set(readStoredIdList(DELETED_IDS_STORAGE_KEY));
    try {
      const saved = localStorage.getItem(APPOINTMENTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Appointment[];
        if (Array.isArray(parsed)) {
          return parsed.filter((a) => !deletedSet.has(a.id));
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_APPOINTMENTS.filter((a) => !deletedSet.has(a.id));
  });
  const appointmentsRef = React.useRef<Appointment[]>(appointments);
  appointmentsRef.current = appointments;

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(APPOINTMENTS_STORAGE_KEY, JSON.stringify(appointments));
    } catch {
      // Ignore quota errors
    }
  }, [appointments]);

  const [firebaseUserEmail, setFirebaseUserEmail] = useState<string | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'cloud' | 'saving' | 'local' | 'error'>('local');

  // Clear legacy Web Storage auth entries and only initialize Firebase Auth on admin devices / when login modal opens
  useEffect(() => {
    try {
      sessionStorage.removeItem('dr_mario_team_token');
      sessionStorage.removeItem('dr_mario_auth_email');
      sessionStorage.removeItem('dr_mario_clinic_auth');
    } catch {
      // Ignore storage errors
    }

    let hasAdminDeviceHint = false;
    let hasPendingGoogleRedirect = false;
    try {
      hasAdminDeviceHint = localStorage.getItem('dr_mario_admin_device') === '1';
      hasPendingGoogleRedirect = sessionStorage.getItem('dr_mario_pending_google_redirect') === '1';
    } catch {
      hasAdminDeviceHint = false;
      hasPendingGoogleRedirect = false;
    }

    if (!hasAdminDeviceHint && !hasPendingGoogleRedirect && !loginModalOpen) {
      return;
    }

    let cancelled = false;
    let unsub: (() => void) | undefined;

    const timer = window.setTimeout(async () => {
      try {
        const [
          { onAuthStateChanged },
          {
            firebaseAuth,
            consumeClinicGoogleRedirect,
            isAuthorizedClinicEmail,
          },
        ] = await Promise.all([
          import('firebase/auth'),
          import('./lib/firebaseAuth'),
        ]);
        if (cancelled) return;

        if (hasPendingGoogleRedirect) {
          const redirectResult = await consumeClinicGoogleRedirect();
          if (!cancelled && redirectResult?.idToken) {
            let authenticatedViaBackend = false;
            try {
              const res = await fetch('/api/team-auth/google-login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ idToken: redirectResult.idToken }),
              });
              const isJson = (res.headers.get('content-type') || '').includes('application/json');
              const data = isJson ? await res.json().catch(() => null) : null;
              if (!cancelled && res.ok && data?.ok && data?.token) {
                authenticatedViaBackend = true;
                try {
                  localStorage.setItem('dr_mario_admin_device', '1');
                } catch {
                  // Ignore storage errors
                }
                setTeamToken(data.token);
                setCurrentTeamEmail(data.email || redirectResult.email);
                setIsTeamAuthenticated(true);
                setLoginModalOpen(false);
                setPortalModalOpen(true);
              }
            } catch {
              // Fall back below if static deploy has no /api route
            }

            if (!authenticatedViaBackend && !cancelled && isAuthorizedClinicEmail(redirectResult.email)) {
              try {
                localStorage.setItem('dr_mario_admin_device', '1');
              } catch {
                // Ignore storage errors
              }
              setTeamToken(redirectResult.idToken);
              setCurrentTeamEmail(redirectResult.email);
              setIsTeamAuthenticated(true);
              setLoginModalOpen(false);
              setPortalModalOpen(true);
            }
          }
        }

        unsub = onAuthStateChanged(firebaseAuth, (user) => {
          const verifiedEmail =
            user && user.emailVerified && user.email ? user.email.toLowerCase() : null;
          setFirebaseUserEmail(verifiedEmail);
          setFirebaseAuthReady(true);
        });
      } catch {
        // Ignore background Firebase init failure on offline clients
      }
    }, 50);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (unsub) unsub();
    };
  }, [loginModalOpen]);

  // Sync with backend server store when team session token is active (supports Email+Password & Google logins)
  useEffect(() => {
    if (!isTeamAuthenticated || !teamToken) return;
    let cancelled = false;

    fetch('/api/clinic/appointments', {
      headers: { Authorization: `Bearer ${teamToken}` },
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data: { ok?: boolean; appointments?: Appointment[]; deletedIds?: string[] } | null) => {
        if (cancelled || !data?.ok) return;
        const serverAppointments = Array.isArray(data.appointments) ? data.appointments : [];
        const serverDeleted = Array.isArray(data.deletedIds) ? data.deletedIds : [];

        const localDirtySet = new Set(readStoredIdList(DIRTY_IDS_STORAGE_KEY));
        const localDeleted = readStoredIdList(DELETED_IDS_STORAGE_KEY);
        const mergedDeletedSet = new Set(
          [...localDeleted, ...serverDeleted].filter((id) => !localDirtySet.has(id))
        );
        writeStoredIdList(DELETED_IDS_STORAGE_KEY, Array.from(mergedDeletedSet));

        setAppointments((prev) => {
          const map = new Map<string, Appointment>();
          for (const apt of prev) {
            if (!mergedDeletedSet.has(apt.id)) {
              map.set(apt.id, apt);
            }
          }
          for (const sApt of serverAppointments) {
            if (!mergedDeletedSet.has(sApt.id) && !localDirtySet.has(sApt.id)) {
              map.set(sApt.id, sApt);
            }
          }
          return Array.from(map.values());
        });

        // Push any locally dirty appointments to server store so nothing edited offline/before login is lost
        const currentDirtyIds = readStoredIdList(DIRTY_IDS_STORAGE_KEY);
        for (const id of currentDirtyIds) {
          const pendingApt = appointmentsRef.current.find((a) => a.id === id);
          if (pendingApt) {
            fetch('/api/clinic/appointments/upsert', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${teamToken}`,
              },
              body: JSON.stringify({ appointment: pendingApt }),
            }).catch(() => {});
          }
        }
      })
      .catch(() => {
        // Ignore server store unavailability on static deployments
      });

    return () => {
      cancelled = true;
    };
  }, [isTeamAuthenticated, teamToken]);

  // Subscribe to live Cloud Firestore appointments & flush any pending local edits when authenticated as clinic admin
  useEffect(() => {
    const isAuthorizedAdminEmail =
      firebaseUserEmail === 'drmarioayoub@gmail.com' ||
      firebaseUserEmail === 'saqqaratoursllc@gmail.com';
    if (!firebaseAuthReady || !isTeamAuthenticated || !isAuthorizedAdminEmail) {
      setCloudSyncStatus('local');
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    setCloudSyncStatus('cloud');

    import('./lib/firebaseDb')
      .then(async ({ subscribeToAppointments, upsertAppointmentInFirestore, deleteAppointmentFromFirestore }) => {
        if (cancelled) return;

        // 1. Flush any dirty appointments (edited while signed in via password or offline) up to Firestore first
        const dirtyIds = readStoredIdList(DIRTY_IDS_STORAGE_KEY);
        const deletedIds = readStoredIdList(DELETED_IDS_STORAGE_KEY);

        if (dirtyIds.length > 0 || deletedIds.length > 0) {
          setCloudSyncStatus('saving');
          for (const dirtyId of dirtyIds) {
            const pendingApt = appointmentsRef.current.find((a) => a.id === dirtyId);
            if (pendingApt) {
              try {
                await upsertAppointmentInFirestore(pendingApt);
                clearIdDirty(dirtyId);
              } catch (err) {
                console.error('Failed to flush pending appointment update to Firestore:', err);
                if (!cancelled) setCloudSyncStatus('error');
              }
            } else {
              clearIdDirty(dirtyId);
            }
          }

          for (const deletedId of deletedIds) {
            if (!dirtyIds.includes(deletedId)) {
              try {
                await deleteAppointmentFromFirestore(deletedId);
              } catch (err) {
                console.error('Failed to flush appointment deletion to Firestore:', err);
              }
            }
          }
          if (!cancelled) setCloudSyncStatus('cloud');
        }

        if (cancelled) return;

        // 2. Listen to real-time Firestore updates without clobbering unsynced edits or resurrecting deleted samples
        unsubscribe = subscribeToAppointments(
          (firestoreAppointments) => {
            const previouslySyncedSet = new Set(readStoredIdList(SYNCED_IDS_STORAGE_KEY));
            const nextSyncedIds = Array.from(
              new Set([...previouslySyncedSet, ...firestoreAppointments.map((a) => a.id)])
            );
            writeStoredIdList(SYNCED_IDS_STORAGE_KEY, nextSyncedIds);

            const deletedSet = new Set(readStoredIdList(DELETED_IDS_STORAGE_KEY));
            const dirtySet = new Set(readStoredIdList(DIRTY_IDS_STORAGE_KEY));
            const firestoreMap = new Map(firestoreAppointments.map((a) => [a.id, a]));

            setAppointments((prev) => {
              const merged = new Map<string, Appointment>();

              // Start with live Firestore docs (authoritative unless currently dirty locally)
              for (const fsApt of firestoreAppointments) {
                if (!deletedSet.has(fsApt.id)) {
                  merged.set(fsApt.id, fsApt);
                }
              }

              // Keep local/unsynced items that haven't been remotely deleted
              for (const localApt of prev) {
                if (deletedSet.has(localApt.id)) continue;
                if (dirtySet.has(localApt.id)) {
                  merged.set(localApt.id, localApt);
                } else if (!firestoreMap.has(localApt.id) && !previouslySyncedSet.has(localApt.id)) {
                  merged.set(localApt.id, localApt);
                }
              }

              // Include non-deleted sample appointments only if not yet overridden in Firestore or deleted
              for (const seed of INITIAL_APPOINTMENTS) {
                if (
                  !deletedSet.has(seed.id) &&
                  !merged.has(seed.id) &&
                  !previouslySyncedSet.has(seed.id)
                ) {
                  merged.set(seed.id, seed);
                }
              }

              return Array.from(merged.values());
            });
            setCloudSyncStatus('cloud');
          },
          () => {
            setCloudSyncStatus('error');
          }
        );
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setCloudSyncStatus('error');
      });

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [firebaseAuthReady, isTeamAuthenticated, firebaseUserEmail]);

  // Adjust document direction, title, and SEO metadata when language changes
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.title =
      lang === 'ar'
        ? 'عيادة د. ماريو أيوب لطب وجراحة الأسنان | العجمي، الإسكندرية'
        : 'Dr. Mario Ayoub Dental Clinic | Luxury Aesthetic Dentistry & Smile Studio';

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute(
        'content',
        lang === 'ar'
          ? 'عيادة د. ماريو أيوب لطب وجراحة الأسنان بالبيطاش، العجمي، الإسكندرية. تجميل الابتسامة بالفينيرز والزيركون، زراعة الأسنان، تقويم الأسنان، والحشو بأعلى معايير التعقيم.'
          : 'Exclusive aesthetic dentistry, digital smile design, and bespoke dental implants led by Dr. Mario Ayoub in Alexandria, Egypt.'
      );
    }

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [lang]);

  const handleToggleLang = () => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  };

  const handleOpenBooking = (serviceId?: string, notes?: string) => {
    setPreSelectedServiceId(serviceId);
    if (notes) setBookingNotes(notes);
    setBookingModalOpen(true);
  };

  // Verify in-memory team session token with backend or active Firebase clinic session on token changes
  useEffect(() => {
    let cancelled = false;
    if (!teamToken) {
      setIsTeamAuthenticated(false);
      return;
    }

    const verifySession = async () => {
      try {
        const res = await fetch('/api/team-auth/session', {
          headers: { Authorization: `Bearer ${teamToken}` },
        });
        const isJson = (res.headers.get('content-type') || '').includes('application/json');
        const data = isJson ? await res.json().catch(() => null) : null;

        if (!cancelled && res.ok && data?.authenticated) {
          setIsTeamAuthenticated(true);
          if (data.email) {
            setCurrentTeamEmail(data.email);
          }
          return;
        }

        // Static hosts (404) or expired Firebase ID token while Firebase user is still signed in
        if (res.status === 404 || res.status === 401 || !data) {
          const { getActiveClinicFirebaseSession } = await import('./lib/firebaseAuth');
          const fbSession = await getActiveClinicFirebaseSession();
          if (!cancelled && fbSession) {
            setIsTeamAuthenticated(true);
            setCurrentTeamEmail(fbSession.email);
            if (fbSession.idToken !== teamToken && res.status === 401) {
              setTeamToken(fbSession.idToken);
            }
            return;
          }
        }

        throw new Error('Invalid session');
      } catch {
        if (cancelled) return;
        try {
          const { getActiveClinicFirebaseSession } = await import('./lib/firebaseAuth');
          const fbSession = await getActiveClinicFirebaseSession();
          if (!cancelled && fbSession) {
            setIsTeamAuthenticated(true);
            setCurrentTeamEmail(fbSession.email);
            return;
          }
        } catch {
          // Ignore Firebase fallback errors
        }
        if (cancelled) return;
        setTeamToken(null);
        setCurrentTeamEmail(null);
        setIsTeamAuthenticated(false);
        setPortalModalOpen(false);
      }
    };

    verifySession();

    return () => {
      cancelled = true;
    };
  }, [teamToken]);

  const handleOpenPortalClick = async () => {
    if (!teamToken || !isTeamAuthenticated || !currentTeamEmail) {
      try {
        const { getActiveClinicFirebaseSession } = await import('./lib/firebaseAuth');
        const fbSession = await getActiveClinicFirebaseSession();
        if (fbSession) {
          setTeamToken(fbSession.idToken);
          setCurrentTeamEmail(fbSession.email);
          setIsTeamAuthenticated(true);
          setPortalModalOpen(true);
          return;
        }
      } catch {
        // Ignore Firebase check errors
      }
      setTeamToken(null);
      setCurrentTeamEmail(null);
      setIsTeamAuthenticated(false);
      setLoginModalOpen(true);
      return;
    }

    try {
      const res = await fetch('/api/team-auth/session', {
        headers: { Authorization: `Bearer ${teamToken}` },
        cache: 'no-store',
      });
      const isJson = (res.headers.get('content-type') || '').includes('application/json');
      const data = isJson ? await res.json().catch(() => null) : null;
      if (res.ok && data?.authenticated && typeof data?.email === 'string' && data.email.trim()) {
        setCurrentTeamEmail(data.email);
        setIsTeamAuthenticated(true);
        setPortalModalOpen(true);
        return;
      }
      if (res.status === 404 || res.status === 401 || !data) {
        const { getActiveClinicFirebaseSession } = await import('./lib/firebaseAuth');
        const fbSession = await getActiveClinicFirebaseSession();
        if (fbSession) {
          setTeamToken(fbSession.idToken);
          setCurrentTeamEmail(fbSession.email);
          setIsTeamAuthenticated(true);
          setPortalModalOpen(true);
          return;
        }
      }
    } catch {
      try {
        const { getActiveClinicFirebaseSession } = await import('./lib/firebaseAuth');
        const fbSession = await getActiveClinicFirebaseSession();
        if (fbSession) {
          setTeamToken(fbSession.idToken);
          setCurrentTeamEmail(fbSession.email);
          setIsTeamAuthenticated(true);
          setPortalModalOpen(true);
          return;
        }
      } catch {
        // Fall through to login modal
      }
    }

    setTeamToken(null);
    setCurrentTeamEmail(null);
    setIsTeamAuthenticated(false);
    setLoginModalOpen(true);
  };

  const handleLoginSuccess = (token: string, email: string) => {
    setTeamToken(token);
    setCurrentTeamEmail(email);
    setIsTeamAuthenticated(true);
    setLoginModalOpen(false);
    setPortalModalOpen(true);
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem('dr_mario_admin_device');
    } catch {
      // Ignore storage errors
    }
    try {
      const { signOutClinicGoogle } = await import('./lib/firebaseAuth');
      await signOutClinicGoogle();
    } catch {
      // Ignore Firebase sign-out error
    }
    if (teamToken) {
      try {
        await fetch('/api/team-auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${teamToken}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    setTeamToken(null);
    setCurrentTeamEmail(null);
    setIsTeamAuthenticated(false);
    setPortalModalOpen(false);
  };

  const persistUpsertEverywhere = (updatedApt: Appointment) => {
    markIdDirty(updatedApt.id);

    if (teamToken) {
      fetch('/api/clinic/appointments/upsert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${teamToken}`,
        },
        body: JSON.stringify({ appointment: updatedApt }),
      }).catch(() => {});
    }

    import('./lib/firebaseDb')
      .then(async ({ isCloudAdminActive, upsertAppointmentInFirestore }) => {
        if (!isCloudAdminActive()) {
          setCloudSyncStatus('local');
          return;
        }
        setCloudSyncStatus('saving');
        await upsertAppointmentInFirestore(updatedApt);
        clearIdDirty(updatedApt.id);
        setCloudSyncStatus('cloud');
      })
      .catch((err) => {
        console.error(err);
        setCloudSyncStatus('error');
      });
  };

  const handleLinkGoogleSync = async () => {
    try {
      const { signInWithClinicGoogle } = await import('./lib/firebaseAuth');
      const outcome = await signInWithClinicGoogle(currentTeamEmail || undefined);
      if (outcome.redirected) return;
      const res = await fetch('/api/team-auth/google-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: outcome.idToken }),
      });
      const data = await res.json();
      if (res.ok && data?.ok && data?.token) {
        try {
          localStorage.setItem('dr_mario_admin_device', '1');
        } catch {
          // Ignore storage error
        }
        setTeamToken(data.token);
        setCurrentTeamEmail(data.email || outcome.email);
        setIsTeamAuthenticated(true);
      }
    } catch (err) {
      console.error('Google sync link failed:', err);
    }
  };

  const handleBookingConfirmed = (newAppointment: Appointment) => {
    setAppointments((prev) => {
      if (prev.some((a) => a.id === newAppointment.id)) return prev;
      return [newAppointment, ...prev];
    });
  };

  const handleUpdateAppointment = (updatedApt: Appointment) => {
    setAppointments((prev) => {
      const exists = prev.some((apt) => apt.id === updatedApt.id);
      return exists
        ? prev.map((apt) => (apt.id === updatedApt.id ? updatedApt : apt))
        : [updatedApt, ...prev];
    });
    persistUpsertEverywhere(updatedApt);
  };

  const handleUpdateStatus = (appointmentId: string, newStatus: AppointmentStatus) => {
    let updatedApt: Appointment | undefined;
    setAppointments((prev) =>
      prev.map((apt) => {
        if (apt.id === appointmentId) {
          updatedApt = { ...apt, status: newStatus };
          return updatedApt;
        }
        return apt;
      })
    );
    const targetApt =
      updatedApt ||
      (() => {
        const found = appointmentsRef.current.find((a) => a.id === appointmentId);
        return found ? { ...found, status: newStatus } : undefined;
      })();

    if (targetApt) {
      markIdDirty(appointmentId);
      if (teamToken) {
        fetch('/api/clinic/appointments/upsert', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${teamToken}`,
          },
          body: JSON.stringify({ appointment: targetApt }),
        }).catch(() => {});
      }
    }

    import('./lib/firebaseDb')
      .then(async ({ isCloudAdminActive, updateAppointmentStatusInFirestore }) => {
        if (!isCloudAdminActive()) {
          setCloudSyncStatus('local');
          return;
        }
        setCloudSyncStatus('saving');
        await updateAppointmentStatusInFirestore(appointmentId, newStatus, targetApt);
        clearIdDirty(appointmentId);
        setCloudSyncStatus('cloud');
      })
      .catch((err) => {
        console.error(err);
        setCloudSyncStatus('error');
      });
  };

  const handleUpdatePatientCost = (
    appointmentId: string,
    totalCost: number,
    paidAmount: number,
    paymentStatus: PaymentStatus
  ) => {
    let updatedApt: Appointment | undefined;
    setAppointments((prev) =>
      prev.map((apt) => {
        if (apt.id === appointmentId) {
          updatedApt = { ...apt, totalCost, paidAmount, paymentStatus };
          return updatedApt;
        }
        return apt;
      })
    );
    const targetApt =
      updatedApt ||
      (() => {
        const found = appointmentsRef.current.find((a) => a.id === appointmentId);
        return found ? { ...found, totalCost, paidAmount, paymentStatus } : undefined;
      })();

    if (targetApt) {
      markIdDirty(appointmentId);
      if (teamToken) {
        fetch('/api/clinic/appointments/upsert', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${teamToken}`,
          },
          body: JSON.stringify({ appointment: targetApt }),
        }).catch(() => {});
      }
    }

    import('./lib/firebaseDb')
      .then(async ({ isCloudAdminActive, updateAppointmentCostInFirestore }) => {
        if (!isCloudAdminActive()) {
          setCloudSyncStatus('local');
          return;
        }
        setCloudSyncStatus('saving');
        await updateAppointmentCostInFirestore(
          appointmentId,
          totalCost,
          paidAmount,
          paymentStatus,
          targetApt
        );
        clearIdDirty(appointmentId);
        setCloudSyncStatus('cloud');
      })
      .catch((err) => {
        console.error(err);
        setCloudSyncStatus('error');
      });
  };

  const handleAddAppointment = (newAppointment: Appointment) => {
    setAppointments((prev) => [newAppointment, ...prev]);
    persistUpsertEverywhere(newAppointment);
  };

  const handleRescheduleAppointment = (
    appointmentId: string,
    date: string,
    timeSlot: string
  ) => {
    let updatedApt: Appointment | undefined;
    setAppointments((prev) =>
      prev.map((apt) => {
        if (apt.id === appointmentId) {
          updatedApt = { ...apt, date, timeSlot };
          return updatedApt;
        }
        return apt;
      })
    );
    const targetApt =
      updatedApt ||
      (() => {
        const found = appointmentsRef.current.find((a) => a.id === appointmentId);
        return found ? { ...found, date, timeSlot } : undefined;
      })();

    if (targetApt) {
      markIdDirty(appointmentId);
      if (teamToken) {
        fetch('/api/clinic/appointments/upsert', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${teamToken}`,
          },
          body: JSON.stringify({ appointment: targetApt }),
        }).catch(() => {});
      }
    }

    import('./lib/firebaseDb')
      .then(async ({ isCloudAdminActive, rescheduleAppointmentInFirestore }) => {
        if (!isCloudAdminActive()) {
          setCloudSyncStatus('local');
          return;
        }
        setCloudSyncStatus('saving');
        await rescheduleAppointmentInFirestore(appointmentId, date, timeSlot, targetApt);
        clearIdDirty(appointmentId);
        setCloudSyncStatus('cloud');
      })
      .catch((err) => {
        console.error(err);
        setCloudSyncStatus('error');
      });
  };

  const handleDeleteAppointment = (appointmentId: string) => {
    setAppointments((prev) => prev.filter((apt) => apt.id !== appointmentId));
    clearIdDirty(appointmentId);
    const deleted = readStoredIdList(DELETED_IDS_STORAGE_KEY);
    if (!deleted.includes(appointmentId)) {
      writeStoredIdList(DELETED_IDS_STORAGE_KEY, [...deleted, appointmentId]);
    }

    if (teamToken) {
      fetch(`/api/clinic/appointments/${encodeURIComponent(appointmentId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${teamToken}` },
      }).catch(() => {});
    }

    import('./lib/firebaseDb')
      .then(async ({ isCloudAdminActive, deleteAppointmentFromFirestore }) => {
        if (!isCloudAdminActive()) return;
        setCloudSyncStatus('saving');
        await deleteAppointmentFromFirestore(appointmentId);
        setCloudSyncStatus('cloud');
      })
      .catch((err) => {
        console.error(err);
        setCloudSyncStatus('error');
      });
  };

  const isAr = lang === 'ar';

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`min-h-screen w-full max-w-full overflow-x-hidden bg-[#ede3d2] text-[#142319] selection:bg-[#d4af37]/25 selection:text-[#142319] pb-16 lg:pb-0 ${
          lang === 'ar' ? 'font-arabic' : 'font-sans'
        }`}
      >
        {/* Top Gold Scroll Progress Indicator */}
        <ScrollProgressBar />

        {/* Subtle luxury ambient gold dust animation (desktop only for fast phone rendering) */}
        <GoldDustCanvas />

        {/* Gold sparkle click motion graphics */}
        <ClickMotionEffects />

        {/* Primary Top Bar Contract */}
        <Navbar
          lang={lang}
          onToggleLang={handleToggleLang}
          onOpenBooking={() => handleOpenBooking()}
          onOpenPortal={handleOpenPortalClick}
        />

        {/* Main Content Area */}
        <main>
          {/* Hero Section featuring Dr. Mario Ayoub */}
          <Hero
            lang={lang}
            onOpenBooking={() => handleOpenBooking()}
            onExploreCases={() => {
              const el = document.getElementById('cases');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
          />

          {/* 1. Dedicated Spotlight on Dr. Mario Ayoub */}
          <DrMarioSpotlight
            lang={lang}
            onOpenBooking={() => handleOpenBooking()}
          />

          {/* 2. Practice Sanctuary & Location with Google Maps link */}
          <LocationContact
            lang={lang}
            onOpenBooking={() => handleOpenBooking()}
          />

          {/* 3. Patients Before/After Clinical Cases */}
          <BeforeAfterSlider
            lang={lang}
            onBookCase={(caseItem: ClinicalCase) => {
              const serviceMapping: Record<string, string> = {
                veneers: 'hollywood-veneers',
                implants: 'guided-implants',
                reconstruction: 'prosthetics',
                scaling: 'scaling-polishing',
                prosthetics: 'prosthetics',
                alignment: 'clear-aligners',
                whitening: 'laser-whitening',
                restorative: 'disease-treatment',
              };
              handleOpenBooking(
                serviceMapping[caseItem.category] || 'hollywood-veneers',
                `Patient referenced case: ${caseItem.title}`
              );
            }}
          />

          {/* 4. Automated Patient Reviews & Feedback Carousel */}
          <PatientReviewsSection lang={lang} />

          {/* 5. Core Services Bento (Last Section) */}
          <ServicesSection
            lang={lang}
            onSelectService={(service: ServiceItem) => {
              handleOpenBooking(service.id, `Selected service: ${service.title}`);
            }}
          />
        </main>

        {/* Quiet Luxury Footer */}
        <Footer
          lang={lang}
          onOpenPortal={handleOpenPortalClick}
          onOpenBooking={() => handleOpenBooking()}
        />

        {/* Mobile Sticky Quick Action Bar */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#ede3d2]/95 backdrop-blur-md border-t border-[#d4af37]/40 px-4 py-2.5 flex items-center justify-between gap-2 shadow-[0_-6px_22px_rgba(20,35,25,0.12)]">
          <a
            href={`tel:${CLINIC_INFO.phone}`}
            className="flex-1 py-2 px-2.5 rounded-lg bg-[#142319] hover:bg-[#1a2d20] border border-[#d4af37]/45 text-[#fae8b4] text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <PhoneCall className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>{isAr ? 'اتصال' : 'Call'}</span>
          </a>

          <a
            href={CLINIC_INFO.whatsappDirect}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2 px-2.5 rounded-lg bg-[#25D366] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
          >
            <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
            <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
          </a>

          <button
            onClick={() => handleOpenBooking()}
            className="flex-1 py-2 px-2.5 rounded-lg bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#0a120c] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md"
          >
            <Calendar className="w-3.5 h-3.5 text-[#0a120c]" />
            <span>{isAr ? 'حجز' : 'Book'}</span>
          </button>
        </div>

        {/* Seamless Multi-Step Booking Modal */}
        {bookingModalOpen && (
          <ModalErrorBoundary lang={lang} onReset={() => setBookingModalOpen(false)}>
            <Suspense fallback={<ToothLoader lang={lang} />}>
              <BookingModal
                isOpen={bookingModalOpen}
                onClose={() => setBookingModalOpen(false)}
                lang={lang}
                preSelectedServiceId={preSelectedServiceId}
                initialNotes={bookingNotes}
                onBookingConfirmed={handleBookingConfirmed}
              />
            </Suspense>
          </ModalErrorBoundary>
        )}

        {/* Team Sign In Security Modal for Clinic Portal */}
        {loginModalOpen && (
          <ClinicPortalLoginModal
            isOpen={loginModalOpen}
            onClose={() => setLoginModalOpen(false)}
            onLoginSuccess={handleLoginSuccess}
            lang={lang}
          />
        )}

        {/* Clinic Management & Schedule Command Console with Patient Cost & Billing */}
        {portalModalOpen && isTeamAuthenticated && (
          <ModalErrorBoundary lang={lang} onReset={() => setPortalModalOpen(false)}>
            <Suspense fallback={<ToothLoader lang={lang} />}>
              <ClinicManagementPortal
                isOpen={portalModalOpen && isTeamAuthenticated}
                onClose={() => setPortalModalOpen(false)}
                lang={lang}
                appointments={appointments}
                onUpdateStatus={handleUpdateStatus}
                onUpdatePatientCost={handleUpdatePatientCost}
                onRescheduleAppointment={handleRescheduleAppointment}
                onUpdateAppointment={handleUpdateAppointment}
                onAddAppointment={handleAddAppointment}
                onDeleteAppointment={handleDeleteAppointment}
                onLogout={handleLogout}
                authToken={teamToken}
                currentTeamEmail={currentTeamEmail}
                cloudSyncStatus={cloudSyncStatus}
                onLinkGoogleSync={handleLinkGoogleSync}
              />
            </Suspense>
          </ModalErrorBoundary>
        )}
      </div>
    </MotionConfig>
  );
}
