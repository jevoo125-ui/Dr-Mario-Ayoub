import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocFromServer,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { firebaseApp, firebaseAuth } from './firebaseAuth';
import { Appointment, AppointmentStatus, PaymentStatus } from '../types';

export const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

export function isCloudAdminActive(): boolean {
  const user = firebaseAuth.currentUser;
  const email = user?.email?.trim().toLowerCase();
  return Boolean(
    user &&
      user.emailVerified &&
      (email === 'drmarioayoub@gmail.com' || email === 'saqqaratoursllc@gmail.com')
  );
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: firebaseAuth.currentUser?.uid,
      email: firebaseAuth.currentUser?.email,
      emailVerified: firebaseAuth.currentUser?.emailVerified,
      isAnonymous: firebaseAuth.currentUser?.isAnonymous,
      tenantId: firebaseAuth.currentUser?.tenantId,
      providerInfo:
        firebaseAuth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

function sanitizeAppointmentPayload(apt: Appointment) {
  const payload: Record<string, unknown> = {
    id: apt.id.slice(0, 128),
    referenceCode: apt.referenceCode.slice(0, 24),
    patientName: apt.patientName.trim().slice(0, 100),
    patientPhone: apt.patientPhone.trim().slice(0, 30),
    serviceId: apt.serviceId.slice(0, 60),
    serviceName: apt.serviceName.slice(0, 160),
    serviceNameAr: apt.serviceNameAr.slice(0, 160),
    date: apt.date.slice(0, 10),
    timeSlot: apt.timeSlot.slice(0, 60),
    status: apt.status,
    preferredLanguage: apt.preferredLanguage,
    createdAt: apt.createdAt.slice(0, 40),
    createdAtServer: serverTimestamp(),
    totalCost: typeof apt.totalCost === 'number' ? Math.max(0, apt.totalCost) : 1500,
    paidAmount: typeof apt.paidAmount === 'number' ? Math.max(0, apt.paidAmount) : 0,
    paymentStatus: apt.paymentStatus || 'unpaid',
  };

  if (apt.patientEmail && apt.patientEmail.trim()) {
    payload.patientEmail = apt.patientEmail.trim().slice(0, 120);
  }
  if (apt.preferredDay && apt.preferredDay.trim()) {
    payload.preferredDay = apt.preferredDay.trim().slice(0, 120);
  }
  if (apt.notes && apt.notes.trim()) {
    payload.notes = apt.notes.trim().slice(0, 500);
  }
  if (typeof apt.isVip === 'boolean') {
    payload.isVip = apt.isVip;
  }

  return payload;
}

export async function saveAppointmentToFirestore(apt: Appointment): Promise<void> {
  const docPath = `appointments/${apt.id}`;
  try {
    await setDoc(doc(db, 'appointments', apt.id), sanitizeAppointmentPayload(apt));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

function isNotFoundError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'not-found'
  );
}

export async function upsertAppointmentInFirestore(apt: Appointment): Promise<void> {
  const docPath = `appointments/${apt.id}`;
  const mutableUpdates: Record<string, unknown> = {
    patientName: apt.patientName.trim().slice(0, 100),
    patientPhone: apt.patientPhone.trim().slice(0, 30),
    patientEmail: (apt.patientEmail || '').trim().slice(0, 120),
    serviceId: apt.serviceId.slice(0, 60),
    serviceName: apt.serviceName.slice(0, 160),
    serviceNameAr: apt.serviceNameAr.slice(0, 160),
    date: apt.date.slice(0, 10),
    timeSlot: apt.timeSlot.slice(0, 60),
    preferredDay: (apt.preferredDay || '').trim().slice(0, 120),
    status: apt.status,
    notes: (apt.notes || '').trim().slice(0, 500),
    preferredLanguage: apt.preferredLanguage,
    isVip: Boolean(apt.isVip),
    totalCost: typeof apt.totalCost === 'number' ? Math.min(1000000, Math.max(0, apt.totalCost)) : 1500,
    paidAmount: typeof apt.paidAmount === 'number' ? Math.min(1000000, Math.max(0, apt.paidAmount)) : 0,
    paymentStatus: apt.paymentStatus || 'unpaid',
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'appointments', apt.id), mutableUpdates);
  } catch (error) {
    if (isNotFoundError(error)) {
      await saveAppointmentToFirestore(apt);
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function updateAppointmentStatusInFirestore(
  appointmentId: string,
  status: AppointmentStatus,
  fallbackApt?: Appointment
): Promise<void> {
  const docPath = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isNotFoundError(error)) {
      if (fallbackApt) {
        await saveAppointmentToFirestore({ ...fallbackApt, status });
      }
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function rescheduleAppointmentInFirestore(
  appointmentId: string,
  date: string,
  timeSlot: string,
  fallbackApt?: Appointment
): Promise<void> {
  const docPath = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      date: date.slice(0, 10),
      timeSlot: timeSlot.slice(0, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isNotFoundError(error)) {
      if (fallbackApt) {
        await saveAppointmentToFirestore({ ...fallbackApt, date, timeSlot });
      }
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function updateAppointmentCostInFirestore(
  appointmentId: string,
  totalCost: number,
  paidAmount: number,
  paymentStatus: PaymentStatus,
  fallbackApt?: Appointment
): Promise<void> {
  const docPath = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      totalCost: Math.min(1000000, Math.max(0, totalCost)),
      paidAmount: Math.min(1000000, Math.max(0, paidAmount)),
      paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isNotFoundError(error)) {
      if (fallbackApt) {
        await saveAppointmentToFirestore({
          ...fallbackApt,
          totalCost: Math.min(1000000, Math.max(0, totalCost)),
          paidAmount: Math.min(1000000, Math.max(0, paidAmount)),
          paymentStatus,
        });
      }
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteAppointmentFromFirestore(
  appointmentId: string
): Promise<void> {
  const docPath = `appointments/${appointmentId}`;
  try {
    await deleteDoc(doc(db, 'appointments', appointmentId));
  } catch (error) {
    if (isNotFoundError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export function subscribeToAppointments(
  onUpdate: (appointments: Appointment[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const colPath = 'appointments';
  const q = query(collection(db, colPath), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Appointment[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: String(data.id || docSnap.id),
          referenceCode: String(data.referenceCode || ''),
          patientName: String(data.patientName || ''),
          patientPhone: String(data.patientPhone || ''),
          patientEmail: data.patientEmail ? String(data.patientEmail) : undefined,
          serviceId: String(data.serviceId || ''),
          serviceName: String(data.serviceName || ''),
          serviceNameAr: String(data.serviceNameAr || ''),
          date: String(data.date || ''),
          timeSlot: String(data.timeSlot || ''),
          preferredDay: data.preferredDay ? String(data.preferredDay) : undefined,
          status: (data.status as AppointmentStatus) || 'confirmed',
          notes: data.notes ? String(data.notes) : undefined,
          preferredLanguage: data.preferredLanguage === 'ar' ? 'ar' : 'en',
          createdAt: String(data.createdAt || new Date().toISOString()),
          isVip: Boolean(data.isVip),
          totalCost: typeof data.totalCost === 'number' ? data.totalCost : 1500,
          paidAmount: typeof data.paidAmount === 'number' ? data.paidAmount : 0,
          paymentStatus: (data.paymentStatus as PaymentStatus) || 'unpaid',
        };
      });
      onUpdate(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  );
}
