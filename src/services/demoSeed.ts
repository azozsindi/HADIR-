import type { AttendanceEntry, EventConfig, UserAccount } from '../types';

/**
 * DEMO DATA NOTICE (Phase 1 — UI/UX Prototype)
 * ------------------------------------------------------------
 * These records are strictly demo/trial values for interface
 * testing before connecting Firebase Auth, Firestore, and
 * Cloud Functions in Phase 2.
 */

export interface DemoCredential {
  account: UserAccount;
  /** Demo password used only for local UI sign-in simulation */
  demoPasscode: string;
  description: string;
}

export const DEMO_ACCOUNTS: DemoCredential[] = [
  {
    account: {
      id: 'usr_mgr_01',
      username: 'manager',
      fullName: 'عبدالله السالم',
      role: 'manager',
      roleLabel: 'الحساب الموحد — صلاحية كاملة',
      gateName: 'بوابة التحكم الرئيسية',
    },
    demoPasscode: 'hadir123',
    description:
      'حساب واحد فقط للوصول إلى جميع شاشات النظام: لوحة التحكم، ماسح QR الموحد، شاشة المراقبة، رمز الدعوة، وسجل الحضور',
  },
];

export const INITIAL_DEMO_EVENT: EventConfig = {
  id: 'evt_demo_2026_01',
  name: 'ملتقى الابتكار التقني السنوي — الرياض',
  venue: 'القاعة الكبرى — مركز المؤتمرات الدولي (جناح أ)',
  dateLabel: 'الأربعاء 2 ديسمبر 2026',
  timeWindow: '06:00 مساءً — 11:00 مساءً',
  maxCapacity: 25,
  unifiedQrCode: 'HADIR-UNIFIED-2026-RIYADH-HALL-A',
  warningThresholdPercent: 90,
  alarmThresholdPercent: 100,
  isDemoData: true,
};

const DEMO_OFFICERS = [
  { id: 'usr_sec_01', name: 'فهد الدوسري', gate: 'البوابة الرئيسية (أ)' },
  { id: 'usr_sec_02', name: 'سلمان العتيبي', gate: 'البوابة الشرقية (ب)' },
  { id: 'usr_sec_03', name: 'خالد القحطاني', gate: 'بوابة كبار الشخصيات (ج)' },
];

/**
 * Generates 20 clearly labeled demo check-in entries (each = 1 person)
 * against a default demo capacity of 25 (80% occupancy).
 * That makes testing 90% warning (3 more entries) and 100% alarm (5 more entries)
 * immediate and intuitive in Phase 1.
 */
export function buildInitialDemoLogs(unifiedQrCode: string): AttendanceEntry[] {
  const now = Date.now();
  const entries: AttendanceEntry[] = [];
  const initialCount = 20;

  for (let i = 0; i < initialCount; i++) {
    const sequence = 1001 + i;
    const officer = DEMO_OFFICERS[i % DEMO_OFFICERS.length];
    // Spread entries over the last 55 minutes
    const offsetMinutes = (initialCount - i) * 2.5;
    const timestamp = new Date(now - offsetMinutes * 60 * 1000).toISOString();

    entries.push({
      id: `demo_log_${sequence}`,
      operationNumber: `HD-${sequence}`,
      officerId: officer.id,
      officerName: officer.name,
      gateName: officer.gate,
      timestamp,
      peopleCount: 1,
      qrTokenUsed: unifiedQrCode,
      status: 'confirmed',
    });
  }

  // Return newest first
  return entries.reverse();
}
