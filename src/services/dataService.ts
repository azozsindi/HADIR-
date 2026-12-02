import type {
  AttendanceEntry,
  CheckInAttemptResult,
  EventConfig,
  OccupancyMetrics,
  UserAccount,
} from '../types';
import { DEMO_ACCOUNTS, INITIAL_DEMO_EVENT, buildInitialDemoLogs } from './demoSeed';

/**
 * HADIR Data Service Interface
 * -------------------------------------------------------------------
 * Architecture designed for Phase 2 Firebase migration:
 * - authenticate() -> Replace with Firebase Authentication (signInWithEmailAndPassword)
 * - getEventConfig() / updateEventConfig() -> Firestore `events/{eventId}` document
 * - getAttendanceLogs() -> Firestore `events/{eventId}/attendanceLogs` onSnapshot listener
 * - confirmSingleEntry() -> Cloud Function / Firestore runTransaction ensuring atomic
 *   capacity check (`currentAttendance < maxCapacity`) before incrementing by 1.
 */
export interface HadirDataService {
  authenticate(username: string, password: string): Promise<UserAccount | null>;
  loadInitialState(): {
    event: EventConfig;
    logs: AttendanceEntry[];
  };
  validateUnifiedQr(scannedValue: string, event: EventConfig): boolean;
  computeMetrics(event: EventConfig, logs: AttendanceEntry[]): OccupancyMetrics;
  createConfirmedEntry(params: {
    event: EventConfig;
    currentLogs: AttendanceEntry[];
    officer: UserAccount;
    scannedToken: string;
  }): CheckInAttemptResult;
}

class DemoHadirDataService implements HadirDataService {
  async authenticate(username: string, password: string): Promise<UserAccount | null> {
    const normalizedUser = username.trim().toLowerCase();
    const normalizedPass = password.trim();

    if (!normalizedUser || !normalizedPass) {
      return null;
    }

    const match = DEMO_ACCOUNTS.find(
      (item) =>
        item.account.username.toLowerCase() === normalizedUser &&
        item.demoPasscode === normalizedPass
    );

    return match ? match.account : null;
  }

  loadInitialState(): { event: EventConfig; logs: AttendanceEntry[] } {
    const event: EventConfig = { ...INITIAL_DEMO_EVENT };
    const logs = buildInitialDemoLogs(event.unifiedQrCode);
    return { event, logs };
  }

  validateUnifiedQr(scannedValue: string, event: EventConfig): boolean {
    return scannedValue.trim() === event.unifiedQrCode.trim();
  }

  computeMetrics(event: EventConfig, logs: AttendanceEntry[]): OccupancyMetrics {
    const currentAttendance = logs.reduce((sum, entry) => sum + entry.peopleCount, 0);
    const maxCapacity = Math.max(1, event.maxCapacity);
    const remainingCapacity = Math.max(0, maxCapacity - currentAttendance);
    const rawPercent = (currentAttendance / maxCapacity) * 100;
    const occupancyPercent = Math.min(100, Math.round(rawPercent * 10) / 10);

    const isFull = currentAttendance >= maxCapacity;
    const isAtWarning = !isFull && occupancyPercent >= event.warningThresholdPercent;
    const capacityLevel = isFull ? 'full' : isAtWarning ? 'warning' : 'normal';

    return {
      currentAttendance,
      maxCapacity,
      remainingCapacity,
      occupancyPercent,
      totalOperations: logs.length,
      capacityLevel,
      isAtWarning,
      isFull,
    };
  }

  createConfirmedEntry(params: {
    event: EventConfig;
    currentLogs: AttendanceEntry[];
    officer: UserAccount;
    scannedToken: string;
  }): CheckInAttemptResult {
    const { event, currentLogs, officer, scannedToken } = params;

    if (!this.validateUnifiedQr(scannedToken, event)) {
      return {
        success: false,
        code: 'INVALID_QR',
        message: 'رمز QR غير مطابق لرمز الدعوة الموحد لهذه المناسبة.',
      };
    }

    const currentAttendance = currentLogs.reduce((sum, entry) => sum + entry.peopleCount, 0);
    if (currentAttendance >= event.maxCapacity) {
      return {
        success: false,
        code: 'CAPACITY_FULL',
        message: 'تم بلوغ الحد الأقصى للطاقة الاستيعابية للقاعة (100%). لا يمكن تسجيل دخول جديد.',
      };
    }

    const nextSeq = 1001 + currentLogs.length;
    const newEntry: AttendanceEntry = {
      id: `demo_log_${nextSeq}_${Date.now()}`,
      operationNumber: `HD-${nextSeq}`,
      officerId: officer.id,
      officerName: officer.fullName,
      gateName: officer.gateName || 'بوابة التحكم الرئيسية',
      timestamp: new Date().toISOString(),
      peopleCount: 1,
      qrTokenUsed: event.unifiedQrCode,
      status: 'confirmed',
    };

    return {
      success: true,
      code: 'CONFIRMED',
      message: `تم تسجيل دخول شخص واحد بنجاح — رقم العملية ${newEntry.operationNumber}`,
      entry: newEntry,
    };
  }
}

export const hadirService: HadirDataService = new DemoHadirDataService();

export function formatArabicTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('ar-SA', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatArabicDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('ar-SA', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);
}
