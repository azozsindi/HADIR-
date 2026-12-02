import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type {
  AttendanceEntry,
  CheckInAttemptResult,
  EventConfig,
  ManagerView,
  OccupancyMetrics,
  UserAccount,
} from '../types';
import { hadirService } from '../services/dataService';
import { securityAudio } from '../services/alarmAudio';

interface HadirContextValue {
  currentUser: UserAccount | null;
  activeManagerView: ManagerView;
  event: EventConfig;
  logs: AttendanceEntry[];
  metrics: OccupancyMetrics;
  totalQrScans: number;
  sessionScanCount: number;
  myTotalScans: number;
  lastScanTimestamp: string | null;
  isEventModalOpen: boolean;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  setActiveManagerView: (view: ManagerView) => void;
  openEventModal: () => void;
  closeEventModal: () => void;
  updateMaxCapacity: (newMax: number) => { ok: boolean; error?: string };
  updateEventDetails: (patch: {
    name: string;
    venue: string;
    dateLabel: string;
    timeWindow: string;
    maxCapacity: number;
  }) => { ok: boolean; error?: string };
  validateUnifiedQr: (scannedToken: string) => boolean;
  confirmSingleCheckIn: (scannedToken: string) => CheckInAttemptResult;
  resetDemoData: () => void;
  clearLogsToZero: () => void;
}

const HadirContext = createContext<HadirContextValue | null>(null);

export function HadirProvider({ children }: { children: React.ReactNode }) {
  const initialData = useMemo(() => hadirService.loadInitialState(), []);

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [activeManagerView, setActiveManagerView] = useState<ManagerView>('dashboard');
  const [event, setEvent] = useState<EventConfig>(initialData.event);
  const [logs, setLogs] = useState<AttendanceEntry[]>(initialData.logs);
  const [sessionScanCount, setSessionScanCount] = useState<number>(0);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  const metrics = useMemo(
    () => hadirService.computeMetrics(event, logs),
    [event, logs]
  );

  const totalQrScans = logs.length;

  const myTotalScans = useMemo(() => {
    if (!currentUser) return 0;
    return logs.filter((entry) => entry.officerId === currentUser.id).length;
  }, [logs, currentUser]);

  const lastScanTimestamp = logs.length > 0 ? logs[0].timestamp : null;

  const login = useCallback(async (username: string, password: string) => {
    const user = await hadirService.authenticate(username, password);
    if (!user) {
      return {
        ok: false,
        error: 'اسم المستخدم أو كلمة المرور غير صحيحة. راجع بيانات الدخول التجريبية أدناه.',
      };
    }
    setCurrentUser(user);
    setSessionScanCount(0);
    if (user.role === 'manager') {
      setActiveManagerView('dashboard');
    }
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    securityAudio.stopAlarm();
    setCurrentUser(null);
    setSessionScanCount(0);
    setActiveManagerView('dashboard');
    setIsEventModalOpen(false);
  }, []);

  const updateMaxCapacity = useCallback(
    (newMax: number) => {
      if (!Number.isInteger(newMax) || newMax < 1) {
        return { ok: false, error: 'يجب إدخال رقم صحيح أكبر من الصفر.' };
      }
      if (newMax < metrics.currentAttendance) {
        return {
          ok: false,
          error: `لا يمكن تعيين الحد الأقصى أقل من الحضور الحالي (${metrics.currentAttendance}).`,
        };
      }
      if (newMax > 100000) {
        return { ok: false, error: 'الحد الأقصى المسموح به هو 100,000 شخص.' };
      }

      setEvent((prev) => ({ ...prev, maxCapacity: newMax }));
      return { ok: true };
    },
    [metrics.currentAttendance]
  );

  const updateEventDetails = useCallback(
    (patch: {
      name: string;
      venue: string;
      dateLabel: string;
      timeWindow: string;
      maxCapacity: number;
    }) => {
      const trimmedName = patch.name.trim();
      const trimmedVenue = patch.venue.trim();
      if (!trimmedName) {
        return { ok: false, error: 'يرجى إدخال اسم المناسبة.' };
      }
      if (!trimmedVenue) {
        return { ok: false, error: 'يرجى إدخال اسم القاعة أو الموقع.' };
      }
      if (!Number.isInteger(patch.maxCapacity) || patch.maxCapacity < 1) {
        return { ok: false, error: 'الحد الأقصى للحضور يجب أن يكون رقماً صحيحاً أكبر من الصفر.' };
      }
      if (patch.maxCapacity < metrics.currentAttendance) {
        return {
          ok: false,
          error: `الحد الأقصى لا يمكن أن يكون أقل من عدد الحضور المسجل حالياً (${metrics.currentAttendance}).`,
        };
      }

      setEvent((prev) => ({
        ...prev,
        name: trimmedName,
        venue: trimmedVenue,
        dateLabel: patch.dateLabel.trim() || prev.dateLabel,
        timeWindow: patch.timeWindow.trim() || prev.timeWindow,
        maxCapacity: patch.maxCapacity,
      }));
      return { ok: true };
    },
    [metrics.currentAttendance]
  );

  const validateUnifiedQr = useCallback(
    (scannedToken: string) => hadirService.validateUnifiedQr(scannedToken, event),
    [event]
  );

  const confirmSingleCheckIn = useCallback(
    (scannedToken: string): CheckInAttemptResult => {
      const actingOfficer: UserAccount = currentUser ?? {
        id: 'usr_sec_01',
        username: 'security1',
        fullName: 'فهد الدوسري',
        role: 'security',
        roleLabel: 'موظف أمن البوابة',
        gateName: 'البوابة الرئيسية (أ)',
      };

      const result = hadirService.createConfirmedEntry({
        event,
        currentLogs: logs,
        officer: actingOfficer,
        scannedToken,
      });

      if (result.success && result.entry) {
        const nextCount = metrics.currentAttendance + 1;
        setLogs((prev) => [result.entry!, ...prev]);
        setSessionScanCount((prev) => prev + 1);
        if (nextCount >= event.maxCapacity) {
          securityAudio.playAlarmBurst();
        } else {
          securityAudio.playConfirmBeep();
        }
      } else {
        securityAudio.playRejectTone();
      }

      return result;
    },
    [currentUser, event, logs, metrics.currentAttendance]
  );

  const resetDemoData = useCallback(() => {
    securityAudio.stopAlarm();
    const fresh = hadirService.loadInitialState();
    setEvent(fresh.event);
    setLogs(fresh.logs);
    setSessionScanCount(0);
  }, []);

  const clearLogsToZero = useCallback(() => {
    securityAudio.stopAlarm();
    setLogs([]);
    setSessionScanCount(0);
  }, []);

  const value = useMemo<HadirContextValue>(
    () => ({
      currentUser,
      activeManagerView,
      event,
      logs,
      metrics,
      totalQrScans,
      sessionScanCount,
      myTotalScans,
      lastScanTimestamp,
      isEventModalOpen,
      login,
      logout,
      setActiveManagerView,
      openEventModal: () => setIsEventModalOpen(true),
      closeEventModal: () => setIsEventModalOpen(false),
      updateMaxCapacity,
      updateEventDetails,
      validateUnifiedQr,
      confirmSingleCheckIn,
      resetDemoData,
      clearLogsToZero,
    }),
    [
      currentUser,
      activeManagerView,
      event,
      logs,
      metrics,
      totalQrScans,
      sessionScanCount,
      myTotalScans,
      lastScanTimestamp,
      isEventModalOpen,
      login,
      logout,
      updateMaxCapacity,
      updateEventDetails,
      validateUnifiedQr,
      confirmSingleCheckIn,
      resetDemoData,
      clearLogsToZero,
    ]
  );

  return <HadirContext.Provider value={value}>{children}</HadirContext.Provider>;
}

export function useHadir(): HadirContextValue {
  const ctx = useContext(HadirContext);
  if (!ctx) {
    throw new Error('useHadir must be used within HadirProvider');
  }
  return ctx;
}
