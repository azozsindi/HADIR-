import React, { useEffect, useState } from 'react';
import { RotateCcw, Save, X } from 'lucide-react';
import { useHadir } from '../context/HadirContext';

export function EventSettingsModal() {
  const {
    event,
    metrics,
    isEventModalOpen,
    closeEventModal,
    updateEventDetails,
    clearLogsToZero,
  } = useHadir();

  const [name, setName] = useState(event.name);
  const [venue, setVenue] = useState(event.venue);
  const [dateLabel, setDateLabel] = useState(event.dateLabel);
  const [timeWindow, setTimeWindow] = useState(event.timeWindow);
  const [maxCapacityStr, setMaxCapacityStr] = useState(String(event.maxCapacity));
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (isEventModalOpen) {
      setName(event.name);
      setVenue(event.venue);
      setDateLabel(event.dateLabel);
      setTimeWindow(event.timeWindow);
      setMaxCapacityStr(String(event.maxCapacity));
      setError(null);
      setConfirmReset(false);
    }
  }, [isEventModalOpen, event]);

  if (!isEventModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMax = Number(maxCapacityStr);
    const res = updateEventDetails({
      name,
      venue,
      dateLabel,
      timeWindow,
      maxCapacity: parsedMax,
    });
    if (!res.ok) {
      setError(res.error ?? 'تعذر حفظ التعديلات.');
      return;
    }
    closeEventModal();
  };

  const handleClearLogs = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    clearLogsToZero();
    closeEventModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-settings-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-lg bg-[#121418] border-t sm:border border-[#2A2F3A] pb-safe">
        <div className="sm:hidden flex justify-center pt-3 pb-1" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[#323846]" />
        </div>

        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#22262F]">
          <div>
            <h2 id="event-settings-title" className="text-lg font-semibold text-white">
              إدارة بيانات المناسبة
            </h2>
            <p className="text-xs text-[#8B93A1] mt-0.5">
              تعديل اسم القاعة، الموعد، والحد الأقصى للطاقة الاستيعابية
            </p>
          </div>
          <button
            type="button"
            onClick={closeEventModal}
            className="min-w-[44px] min-h-[44px] -ml-2 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-[#1B1F27] transition-colors shrink-0"
            aria-label="إغلاق نافذة إدارة المناسبة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 sm:space-y-5">
          {error && (
            <div className="p-3.5 rounded-md bg-red-950/50 border border-red-800/70 text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="evt-name" className="block text-sm font-medium text-[#D1D5DB]">
              اسم المناسبة
            </label>
            <input
              id="evt-name"
              type="text"
              placeholder="مثال: حفل الافتتاح السنوي"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-12 px-3.5 rounded-md bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm focus:border-red-500 focus:outline-none placeholder:text-[#555C6B]"
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="evt-venue" className="block text-sm font-medium text-[#D1D5DB]">
              اسم القاعة / الموقع
            </label>
            <input
              id="evt-venue"
              type="text"
              placeholder="مثال: القاعة الرئيسية"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full h-12 px-3.5 rounded-md bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm focus:border-red-500 focus:outline-none placeholder:text-[#555C6B]"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="evt-date" className="block text-sm font-medium text-[#D1D5DB]">
                التاريخ
              </label>
              <input
                id="evt-date"
                type="text"
                placeholder="اختياري"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                className="w-full h-12 px-3.5 rounded-md bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm focus:border-red-500 focus:outline-none placeholder:text-[#555C6B]"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="evt-time" className="block text-sm font-medium text-[#D1D5DB]">
                فترة الدخول
              </label>
              <input
                id="evt-time"
                type="text"
                placeholder="اختياري"
                value={timeWindow}
                onChange={(e) => setTimeWindow(e.target.value)}
                className="w-full h-12 px-3.5 rounded-md bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm focus:border-red-500 focus:outline-none placeholder:text-[#555C6B]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="evt-max" className="block text-sm font-medium text-[#D1D5DB]">
                الحد الأقصى للحضور (الطاقة الاستيعابية)
              </label>
              <span className="text-xs font-mono tabular-nums text-[#8B93A1]">
                الحضور الحالي: {metrics.currentAttendance}
              </span>
            </div>
            <input
              id="evt-max"
              type="number"
              inputMode="numeric"
              min={Math.max(1, metrics.currentAttendance)}
              max={100000}
              step={1}
              value={maxCapacityStr}
              onChange={(e) => setMaxCapacityStr(e.target.value)}
              className="w-full h-12 px-3.5 rounded-md bg-[#0A0B0D] border border-[#2C313C] text-white font-mono tabular-nums text-base focus:border-red-500 focus:outline-none"
              required
            />
            <p className="text-xs text-[#8B93A1]">
              يتم تفعيل التحذير البصري تلقائياً عند 90% وإطلاق الإنذار الأحمر وإيقاف الدخول عند 100%.
            </p>
          </div>

          <div className="pt-4 border-t border-[#22262F] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleClearLogs}
              className={`min-h-[44px] px-4 rounded-md text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                confirmReset
                  ? 'bg-red-600/20 text-red-300 border border-red-600/60 hover:bg-red-600/30'
                  : 'text-[#9CA3AF] hover:text-white border border-[#2A2F3A] hover:bg-[#1B1F27]'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{confirmReset ? 'اضغط مجدداً لتأكيد تصفير السجل' : 'تصفير سجل الحضور (0)'}</span>
            </button>

            <div className="grid grid-cols-2 sm:flex items-center gap-3">
              <button
                type="button"
                onClick={closeEventModal}
                className="min-h-[48px] sm:min-h-[42px] px-4 rounded-md text-sm font-medium text-[#D1D5DB] border border-[#2A2F3A] hover:bg-[#1B1F27] transition-colors whitespace-nowrap shrink-0"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="min-h-[48px] sm:min-h-[42px] px-5 rounded-md text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Save className="w-4 h-4" />
                <span>حفظ التعديلات</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
