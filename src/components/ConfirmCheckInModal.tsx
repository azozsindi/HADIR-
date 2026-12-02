import { AlertOctagon, CheckCircle2, ShieldCheck, UserPlus, X } from 'lucide-react';
import type { EventConfig, OccupancyMetrics } from '../types';

interface ConfirmCheckInModalProps {
  isOpen: boolean;
  scannedToken: string;
  event: EventConfig;
  metrics: OccupancyMetrics;
  totalQrScans: number;
  sessionScanCount: number;
  officerName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmCheckInModal({
  isOpen,
  scannedToken,
  event,
  metrics,
  totalQrScans,
  sessionScanCount,
  officerName,
  onConfirm,
  onCancel,
}: ConfirmCheckInModalProps) {
  if (!isOpen) return null;

  const isBlockedFull = metrics.isFull;
  const projectedAttendance = Math.min(metrics.maxCapacity, metrics.currentAttendance + 1);
  const projectedPercent = Math.min(
    100,
    Math.round((projectedAttendance / metrics.maxCapacity) * 1000) / 10
  );
  const nextQrScanNumber = totalQrScans + 1;
  const nextSessionScanNumber = sessionScanCount + 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-checkin-title"
    >
      <div className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-lg bg-[#121418] border-t sm:border border-[#2C313C] pb-safe">
        {/* Mobile Sheet Grab Handle */}
        <div className="sm:hidden flex justify-center pt-3 pb-1" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[#323846]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#22262F]">
          <div className="flex items-center gap-2.5 min-w-0">
            {isBlockedFull ? (
              <AlertOctagon className="w-5 h-5 text-red-500 shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
            )}
            <h2 id="confirm-checkin-title" className="text-base font-semibold text-white truncate">
              {isBlockedFull ? 'تعذر الدخول — القاعة مكتملة' : 'تأكيد تسجيل دخول شخص واحد'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="min-w-[44px] min-h-[44px] -ml-2 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-[#1B1F27] transition-colors shrink-0"
            aria-label="إغلاق نافذة التأكيد"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {isBlockedFull ? (
            <div className="p-4 rounded-md bg-red-950/50 border border-red-700/70 space-y-2">
              <p className="text-sm font-semibold text-red-200">
                بلغت القاعة الحد الأقصى للطاقة الاستيعابية (100%).
              </p>
              <p className="text-xs text-red-300/90 leading-relaxed">
                بموجب قواعد النظام، لا يُسمح بتسجيل أي عملية دخول إضافية بعد اكتمال العدد المسموح
                إلا بعد تعديل الحد الأقصى من لوحة تحكم المدير.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 text-emerald-400 text-sm font-medium">
                <div className="flex items-center gap-2.5">
                  <UserPlus className="w-5 h-5 shrink-0" />
                  <span>تم قراءة رمز QR الموحد</span>
                </div>
                <span className="font-mono tabular-nums text-xs text-white shrink-0">
                  المسحة رقم #{nextQrScanNumber}
                </span>
              </div>

              <div className="divide-y divide-[#22262F] border-y border-[#22262F] text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#8B93A1]">عدد مرات مسح هذا الـ QR</span>
                  <span className="font-mono tabular-nums font-bold text-white">
                    {totalQrScans} ← {nextQrScanNumber} مرة
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#8B93A1]">مرات مسحك أنت في هذه الجلسة</span>
                  <span className="font-mono tabular-nums font-semibold text-emerald-400">
                    {sessionScanCount} ← {nextSessionScanNumber} مرة
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#8B93A1]">عدد الأشخاص في العملية</span>
                  <span className="font-mono tabular-nums font-bold text-emerald-400">
                    1 شخص فقط
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#8B93A1]">الحضور بعد التأكيد</span>
                  <span className="font-mono tabular-nums text-white">
                    {projectedAttendance} / {metrics.maxCapacity} ({projectedPercent}%)
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#8B93A1]">موظف الأمن</span>
                  <span className="text-[#D1D5DB]">{officerName}</span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#8B93A1]">الرمز المقروء</span>
                  <span className="font-mono text-xs text-[#9CA3AF] truncate max-w-[175px]" dir="ltr">
                    {scannedToken}
                  </span>
                </div>
              </div>

              {projectedAttendance >= metrics.maxCapacity && (
                <p className="text-xs text-red-300 bg-red-950/40 border border-red-800/60 rounded-md p-3">
                  تنبيه: هذه العملية ستُكمل الطاقة الاستيعابية للقاعة (100%) وتفعّل الإنذار.
                </p>
              )}

              {projectedAttendance < metrics.maxCapacity &&
                projectedPercent >= event.warningThresholdPercent && (
                  <p className="text-xs text-amber-300 bg-amber-950/35 border border-amber-700/60 rounded-md p-3">
                    تنبيه: ستتجاوز نسبة الإشغال 90% بعد تأكيد هذا الدخول.
                  </p>
                )}

              <p className="text-xs text-[#8B93A1]">
                لا يتم احتساب الدخول في العداد الرسمي إلا بعد الضغط على زر «تأكيد الدخول».
              </p>
            </div>
          )}

          {/* Thumb-Friendly Actions */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            {!isBlockedFull ? (
              <>
                <button
                  type="button"
                  onClick={onConfirm}
                  className="min-h-[52px] px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold text-base sm:text-sm inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
                >
                  <CheckCircle2 className="w-5 h-5 sm:w-4 sm:h-4 shrink-0" />
                  <span>تأكيد الدخول</span>
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="min-h-[52px] px-4 rounded-lg bg-[#1A1D24] hover:bg-[#232730] active:scale-[0.98] border border-[#2D323E] text-[#E5E7EB] font-medium text-base sm:text-sm transition-all whitespace-nowrap"
                >
                  إلغاء
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onCancel}
                className="col-span-2 min-h-[52px] px-4 rounded-lg bg-red-600 hover:bg-red-500 active:scale-[0.98] text-white font-semibold text-base sm:text-sm transition-all whitespace-nowrap"
              >
                إغلاق والعودة للماسح
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
