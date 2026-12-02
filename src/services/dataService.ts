import type {
  AttendanceEntry,
  CheckInAttemptResult,
  EventConfig,
  OccupancyMetrics,
  UserAccount,
} from '../types';

/**
 * HADIR Data & Local Storage Service
 * -------------------------------------------------------------------
 * Clean, zero-demo-data implementation using browser storage until
 * Firebase Authentication, Firestore, and Cloud Functions are wired
 * in the next phase.
 */

const STORAGE_KEYS = {
  account: 'hadir_single_account_v1',
  event: 'hadir_event_config_v1',
  logs: 'hadir_attendance_logs_v1',
};

interface StoredAccountRecord {
  account: UserAccount;
  passwordHash: string;
}

function generateUnifiedToken(): string {
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
  const year = new Date().getFullYear();
  return `HADIR-${year}-${randomPart}`;
}

export function createEmptyEventConfig(): EventConfig {
  return {
    id: `evt_${Date.now()}`,
    name: '',
    venue: '',
    dateLabel: '',
    timeWindow: '',
    maxCapacity: 100,
    unifiedQrCode: generateUnifiedToken(),
    warningThresholdPercent: 90,
    alarmThresholdPercent: 100,
    isConfigured: false,
  };
}

async function hashPassword(rawPassword: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(`hadir_salt::${rawPassword}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic encoding if subtle crypto is unavailable
  return btoa(unescape(encodeURIComponent(`hadir_salt::${rawPassword}`)));
}

export interface HadirDataService {
  hasRegisteredAccount(): boolean;
  authenticateOrSetup(
    username: string,
    password: string
  ): Promise<{ ok: boolean; user?: UserAccount; error?: string }>;
  clearRegisteredAccount(): void;
  loadPersistedState(): {
    event: EventConfig;
    logs: AttendanceEntry[];
  };
  saveEventConfig(event: EventConfig): void;
  saveAttendanceLogs(logs: AttendanceEntry[]): void;
  validateUnifiedQr(scannedValue: string, event: EventConfig): boolean;
  computeMetrics(event: EventConfig, logs: AttendanceEntry[]): OccupancyMetrics;
  createConfirmedEntry(params: {
    event: EventConfig;
    currentLogs: AttendanceEntry[];
    officer: UserAccount;
    scannedToken: string;
  }): CheckInAttemptResult;
}

class LocalHadirDataService implements HadirDataService {
  private readAccountRecord(): StoredAccountRecord | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.account);
      if (!raw) return null;
      return JSON.parse(raw) as StoredAccountRecord;
    } catch {
      return null;
    }
  }

  hasRegisteredAccount(): boolean {
    return this.readAccountRecord() !== null;
  }

  async authenticateOrSetup(
    username: string,
    password: string
  ): Promise<{ ok: boolean; user?: UserAccount; error?: string }> {
    const cleanUser = username.trim();
    const cleanPass = password.trim();

    if (cleanUser.length < 2) {
      return { ok: false, error: 'يرجى إدخال اسم مستخدم صالح (حرفان على الأقل).' };
    }
    if (cleanPass.length < 4) {
      return { ok: false, error: 'يرجى إدخال كلمة مرور من 4 أحرف أو أرقام على الأقل.' };
    }

    const passwordHash = await hashPassword(cleanPass);
    const existing = this.readAccountRecord();

    // First-time setup: register this single unified account cleanly without any demo credentials
    if (!existing) {
      const newAccount: UserAccount = {
        id: 'usr_owner_01',
        username: cleanUser,
        fullName: cleanUser,
        role: 'manager',
        roleLabel: 'حساب النظام الموحد',
        gateName: 'بوابة الدخول',
      };
      try {
        localStorage.setItem(
          STORAGE_KEYS.account,
          JSON.stringify({ account: newAccount, passwordHash } satisfies StoredAccountRecord)
        );
      } catch {
        // Ignore quota/storage restrictions
      }
      return { ok: true, user: newAccount };
    }

    // Subsequent logins: verify strictly against the single registered account
    if (
      existing.account.username.toLowerCase() !== cleanUser.toLowerCase() ||
      existing.passwordHash !== passwordHash
    ) {
      return { ok: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' };
    }

    return { ok: true, user: existing.account };
  }

  clearRegisteredAccount(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.account);
    } catch {
      // Ignore storage errors
    }
  }

  loadPersistedState(): { event: EventConfig; logs: AttendanceEntry[] } {
    let event: EventConfig = createEmptyEventConfig();
    let logs: AttendanceEntry[] = [];

    try {
      const rawEvent = localStorage.getItem(STORAGE_KEYS.event);
      if (rawEvent) {
        event = JSON.parse(rawEvent) as EventConfig;
      }
      const rawLogs = localStorage.getItem(STORAGE_KEYS.logs);
      if (rawLogs) {
        logs = JSON.parse(rawLogs) as AttendanceEntry[];
      }
    } catch {
      event = createEmptyEventConfig();
      logs = [];
    }

    return { event, logs };
  }

  saveEventConfig(event: EventConfig): void {
    try {
      localStorage.setItem(STORAGE_KEYS.event, JSON.stringify(event));
    } catch {
      // Ignore storage errors
    }
  }

  saveAttendanceLogs(logs: AttendanceEntry[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(logs));
    } catch {
      // Ignore storage errors
    }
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

    const nextSeq = currentLogs.length + 1;
    const padded = String(nextSeq).padStart(4, '0');
    const newEntry: AttendanceEntry = {
      id: `log_${nextSeq}_${Date.now()}`,
      operationNumber: `HD-${padded}`,
      officerId: officer.id,
      officerName: officer.fullName,
      gateName: officer.gateName || 'بوابة الدخول',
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

export const hadirService: HadirDataService = new LocalHadirDataService();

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
