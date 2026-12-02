export type UserRole = 'manager' | 'security' | 'monitor';

export type ManagerView =
  | 'dashboard'
  | 'qr-invite'
  | 'attendance-log'
  | 'security-scanner'
  | 'security-monitor';

export interface UserAccount {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  roleLabel: string;
  gateName?: string;
}

export interface EventConfig {
  id: string;
  name: string;
  venue: string;
  dateLabel: string;
  timeWindow: string;
  maxCapacity: number;
  unifiedQrCode: string;
  warningThresholdPercent: number; // Default 90
  alarmThresholdPercent: number; // Default 100
  isConfigured: boolean;
}

export interface AttendanceEntry {
  id: string;
  operationNumber: string;
  officerId: string;
  officerName: string;
  gateName: string;
  timestamp: string; // ISO string
  peopleCount: 1; // System rule: every confirmed entry counts strictly 1 person
  qrTokenUsed: string;
  status: 'confirmed';
}

export type CapacityLevel = 'normal' | 'warning' | 'full';

export interface OccupancyMetrics {
  currentAttendance: number;
  maxCapacity: number;
  remainingCapacity: number;
  occupancyPercent: number;
  totalOperations: number;
  capacityLevel: CapacityLevel;
  isAtWarning: boolean; // >= 90% and < 100%
  isFull: boolean; // >= 100%
}

export interface CheckInAttemptResult {
  success: boolean;
  code: 'CONFIRMED' | 'CAPACITY_FULL' | 'INVALID_QR' | 'CANCELLED';
  message: string;
  entry?: AttendanceEntry;
}
