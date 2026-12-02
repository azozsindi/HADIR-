import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Check,
  Edit3,
  Monitor,
  QrCode,
  ScanLine,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useHadir } from '../context/HadirContext';
import { formatArabicTime } from '../services/dataService';
import { OccupancyBar } from '../components/OccupancyBar';

export function ManagerDashboardPage() {
  const {
    event,
    logs,
    metrics,
    setActiveManagerView,
    openEventModal,
    updateMaxCapacity,
    updateEventDetails,
  } = useHadir();

  const [editingCapacity, setEditingCapacity] = useState(false);
  const [capacityDraft, setCapacityDraft] = useState(String(event.maxCapacity));
  const [capacityError, setCapacityError] = useState<string | null>(null);

  // Quick setup form state when starting fresh with zero pre-filled data
  const [setupName, setSetupName] = useState(event.name);
  const [setupVenue, setSetupVenue] = useState(event.venue);
  const [setupMax, setSetupMax] = useState(String(event.maxCapacity));
  const [setupError, setSetupError] = useState<string | null>(null);

  const recentLogs = logs.slice(0, 8);

  const handleQuickSetup = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateEventDetails({
      name: setupName,
      venue: setupVenue,
      dateLabel: '',
      timeWindow: '',
      maxCapacity: Number(setupMax),
    });
    if (!res.ok) {
      setSetupError(res.error ?? 'تعذر حفظ بيانات المناسبة.');
      return;
    }
    setSetupError(null);
  };

  const startInlineEdit = () => {
    setCapacityDraft(String(event.maxCapacity));
    setCapacityError(null);
    setEditingCapacity(true);
  };

  const cancelInlineEdit = () => {
    setEditingCapacity(false);
    setCapacityError(null);
  };

  const saveInlineCapacity = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(capacityDraft);
    const res = updateMaxCapacity(parsed);
    if (!res.ok) {
      setCapacityError(res.error ?? 'قيمة غير صالحة.');
      return;
    }
    setEditingCapacity(false);
    setCapacityError(null);
  };

  return (
    <div className="space-y-6">
      {/* Alert Banner when >= 90% or 100% */}
      {metrics.isFull && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-red-950/60 border border-red-600/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertOctagon className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-red-100">
                إنذار اكتمال الطاقة الاستيعابية (100%) — تم إيقاف تسجيل الدخول
              </p>
              <p className="text-xs text-red-200/90">
                وصل عدد الحضور إلى الحد الأقصى ({metrics.maxCapacity} شخص). لن يتم قبول أي دخول جديد ما لم يتم رفع الحد الأقصى.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openEventModal}
            className="min-h-[42px] px-4 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            تعديل الحد الأقصى
          </button>
        </div>
      )}

      {metrics.isAtWarning && (
        <div
          role="status"
          className="p-4 rounded-lg bg-amber-950/40 border border-amber-600/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-100">
                تحذير اقتراب امتلاء القاعة ({metrics.occupancyPercent}%)
              </p>
              <p className="text-xs text-amber-200/90">
                المتبقي حالياً {metrics.remainingCapacity} مقعد فقط قبل بلوغ الحد الأقصى وتفعيل إيقاف الدخول التلقائي.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveManagerView('security-monitor')}
            className="min-h-[40px] px-3.5 rounded-md border border-amber-500/60 text-amber-200 hover:bg-amber-900/40 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            فتح شاشة المراقبة
          </button>
        </div>
      )}

      {/* First-Time Event Setup Form when no event details exist yet */}
      {!event.isConfigured ? (
        <section className="bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-white">إعداد بيانات المناسبة</h1>
            <p className="text-xs sm:text-sm text-[#9CA3AF]">
              أدخل اسم مناسبتك والقاعة والحد الأقصى للحضور لبدء استخدام النظام ورمز QR الموحد.
            </p>
          </div>

          {setupError && (
            <div className="p-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs sm:text-sm text-red-200">
              {setupError}
            </div>
          )}

          <form onSubmit={handleQuickSetup} className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
            <div className="md:col-span-5 space-y-1.5">
              <label htmlFor="quick-evt-name" className="block text-xs font-medium text-[#D1D5DB]">
                اسم المناسبة
              </label>
              <input
                id="quick-evt-name"
                type="text"
                placeholder="أدخل اسم المناسبة"
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                className="w-full h-12 px-3.5 rounded-lg bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm focus:border-red-500 focus:outline-none placeholder:text-[#555C6B]"
                required
              />
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label htmlFor="quick-evt-venue" className="block text-xs font-medium text-[#D1D5DB]">
                القاعة / الموقع
              </label>
              <input
                id="quick-evt-venue"
                type="text"
                placeholder="اسم القاعة"
                value={setupVenue}
                onChange={(e) => setSetupVenue(e.target.value)}
                className="w-full h-12 px-3.5 rounded-lg bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm focus:border-red-500 focus:outline-none placeholder:text-[#555C6B]"
                required
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="quick-evt-max" className="block text-xs font-medium text-[#D1D5DB]">
                الحد الأقصى
              </label>
              <input
                id="quick-evt-max"
                type="number"
                inputMode="numeric"
                min={1}
                max={100000}
                value={setupMax}
                onChange={(e) => setSetupMax(e.target.value)}
                className="w-full h-12 px-3 rounded-lg bg-[#0A0B0D] border border-[#2C313C] text-white font-mono tabular-nums text-base sm:text-sm focus:border-red-500 focus:outline-none"
                required
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full min-h-[48px] px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold transition-all whitespace-nowrap"
              >
                اعتماد وبدء
              </button>
            </div>
          </form>

          <div className="pt-4 border-t border-[#22262F]">
            <OccupancyBar metrics={metrics} />
          </div>
        </section>
      ) : (
        /* Event Command Hero Panel */
        <section className="bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 sm:gap-5">
            <div className="space-y-1.5 sm:space-y-2 min-w-0">
              {(event.dateLabel || event.timeWindow) && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B93A1]">
                  {event.dateLabel && <span>{event.dateLabel}</span>}
                  {event.dateLabel && event.timeWindow && <span aria-hidden="true">·</span>}
                  {event.timeWindow && <span>{event.timeWindow}</span>}
                </div>
              )}
              <h1 className="text-xl sm:text-3xl font-bold text-white tracking-tight">
                {event.name}
              </h1>
              {event.venue && <p className="text-xs sm:text-sm text-[#9CA3AF]">{event.venue}</p>}
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={openEventModal}
                className="min-h-[46px] px-3.5 sm:px-4 rounded-lg bg-[#1A1D24] hover:bg-[#232833] active:scale-[0.98] border border-[#2E3440] text-xs sm:text-sm font-medium text-white inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                <span>إدارة المناسبة</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveManagerView('qr-invite')}
                className="min-h-[46px] px-3.5 sm:px-5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
              >
                <QrCode className="w-4 h-4 shrink-0" />
                <span>عرض QR الموحد</span>
              </button>
            </div>
          </div>

          {/* Occupancy Progress Section */}
          <div className="pt-4 sm:pt-5 border-t border-[#22262F]">
            <OccupancyBar metrics={metrics} />
          </div>
        </section>
      )}

      {/* Primary KPI Grid (2 columns on phone, 4 columns on desktop) */}
      <section aria-label="إحصائيات القاعة" className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {/* 1. Total Attendance */}
        <div className="bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg p-4 sm:p-5 space-y-1.5 sm:space-y-2">
          <p className="text-xs font-medium text-[#8B93A1]">إجمالي الحضور</p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white">
            {metrics.currentAttendance}
          </p>
          <p className="text-[11px] sm:text-xs text-emerald-400">شخص لكل عملية</p>
        </div>

        {/* 2. Editable Max Capacity */}
        <div className="bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg p-4 sm:p-5 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs font-medium text-[#8B93A1] truncate">الحد الأقصى</p>
            {!editingCapacity && (
              <button
                type="button"
                onClick={startInlineEdit}
                className="min-h-[32px] px-1.5 text-xs font-medium text-[#D1D5DB] hover:text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#8B93A1]" />
                <span>تعديل</span>
              </button>
            )}
          </div>

          {editingCapacity ? (
            <form onSubmit={saveInlineCapacity} className="space-y-2 pt-0.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min={Math.max(1, metrics.currentAttendance)}
                  max={100000}
                  value={capacityDraft}
                  onChange={(e) => setCapacityDraft(e.target.value)}
                  className="w-full min-w-0 h-10 px-2 rounded-md bg-[#0A0B0D] border border-red-500 text-white font-mono tabular-nums text-base sm:text-sm focus:outline-none"
                  aria-label="تعديل الحد الأقصى للحضور"
                  autoFocus
                />
                <button
                  type="submit"
                  className="min-w-[40px] h-10 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shrink-0"
                  aria-label="حفظ الحد الأقصى"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={cancelInlineEdit}
                  className="min-w-[40px] h-10 rounded-md bg-[#1B1F27] hover:bg-[#252A34] text-[#D1D5DB] flex items-center justify-center shrink-0"
                  aria-label="إلغاء التعديل"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {capacityError && <p className="text-[11px] text-red-400">{capacityError}</p>}
            </form>
          ) : (
            <>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white">
                {metrics.maxCapacity}
              </p>
              <p className="text-[11px] sm:text-xs text-[#8B93A1]">قابل للتعديل الفوري</p>
            </>
          )}
        </div>

        {/* 3. Remaining Capacity */}
        <div className="bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg p-4 sm:p-5 space-y-1.5 sm:space-y-2">
          <p className="text-xs font-medium text-[#8B93A1]">العدد المتبقي</p>
          <p
            className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
              metrics.isFull
                ? 'text-red-500'
                : metrics.isAtWarning
                  ? 'text-amber-400'
                  : 'text-white'
            }`}
          >
            {metrics.remainingCapacity}
          </p>
          <p className="text-[11px] sm:text-xs text-[#8B93A1] font-mono tabular-nums">
            الإشغال: {metrics.occupancyPercent}%
          </p>
        </div>

        {/* 4. Unified QR Scan Operations Count */}
        <div className="bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg p-4 sm:p-5 space-y-1.5 sm:space-y-2">
          <p className="text-xs font-medium text-[#8B93A1]">مرات مسح الـ QR</p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white">
            {metrics.totalOperations}
          </p>
          <p className="text-[11px] sm:text-xs text-[#8B93A1]">عمليات مؤكدة بالرمز</p>
        </div>
      </section>

      {/* Quick Operational Shortcuts Row */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveManagerView('security-scanner')}
          className="min-h-[68px] bg-[#121418] hover:bg-[#171A20] active:scale-[0.99] border border-[#242832] rounded-xl sm:rounded-lg p-4 sm:p-5 text-right flex items-center justify-between gap-4 transition-all"
        >
          <div className="space-y-1 min-w-0">
            <p className="text-sm font-semibold text-white">فتح ماسح QR الموحد</p>
            <p className="text-xs text-[#8B93A1] leading-relaxed">
              تشغيل الماسح وتأكيد دخول شخص واحد ومتابعة عدد المسحات
            </p>
          </div>
          <ScanLine className="w-5 h-5 text-emerald-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setActiveManagerView('security-monitor')}
          className="min-h-[68px] bg-[#121418] hover:bg-[#171A20] active:scale-[0.99] border border-[#242832] rounded-xl sm:rounded-lg p-4 sm:p-5 text-right flex items-center justify-between gap-4 transition-all"
        >
          <div className="space-y-1 min-w-0">
            <p className="text-sm font-semibold text-white">فتح شاشة مراقبة الأمن</p>
            <p className="text-xs text-[#8B93A1] leading-relaxed">
              العداد الكبير ومؤشرات التحذير 90% وإنذار 100% وتجربة الصوت
            </p>
          </div>
          <Monitor className="w-5 h-5 text-red-400 shrink-0" />
        </button>
      </section>

      {/* Recent Check-In Logs (Mobile Card List + Desktop Table) */}
      <section className="bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-[#22262F] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white">آخر عمليات تسجيل الدخول</h2>
            <p className="text-xs text-[#8B93A1] mt-0.5">
              أحدث {recentLogs.length} عمليات دخول مؤكدة
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveManagerView('attendance-log')}
            className="min-h-[40px] px-2 text-xs font-medium text-[#D1D5DB] hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <span>السجل الكامل</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentLogs.length === 0 ? (
          <div className="p-8 sm:p-10 text-center space-y-2">
            <p className="text-sm text-[#D1D5DB]">لا توجد عمليات دخول مسجلة حتى الآن.</p>
            <p className="text-xs text-[#8B93A1]">
              تظهر العمليات هنا فور تأكيدها من شاشة الماسح.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Compact List View (Zero Horizontal Scroll) */}
            <div className="md:hidden divide-y divide-[#1D212A]">
              {recentLogs.map((entry) => (
                <div key={entry.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-mono tabular-nums font-semibold text-white">
                        {entry.operationNumber}
                      </span>
                      <span className="text-[#4B5262]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#E5E7EB] truncate">{entry.officerName}</span>
                    </div>
                    <p className="text-xs text-[#8B93A1] truncate">
                      {entry.gateName} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatArabicTime(entry.timestamp)}
                      </span>
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-emerald-400 shrink-0">
                    +{entry.peopleCount}
                  </span>
                </div>
              ))}
            </div>

            {/* Desktop High-Density Data Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-[#22262F] text-xs text-[#8B93A1] bg-[#0F1115]">
                    <th className="py-3 px-6 font-medium">رقم العملية</th>
                    <th className="py-3 px-4 font-medium">موظف الأمن</th>
                    <th className="py-3 px-4 font-medium">البوابة</th>
                    <th className="py-3 px-4 font-medium">وقت الدخول</th>
                    <th className="py-3 px-6 font-medium text-left">الأشخاص</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D212A]">
                  {recentLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#161920] transition-colors">
                      <td className="py-3 px-6 font-mono tabular-nums text-white font-medium whitespace-nowrap">
                        {entry.operationNumber}
                      </td>
                      <td className="py-3 px-4 text-[#E5E7EB] whitespace-nowrap">
                        {entry.officerName}
                      </td>
                      <td className="py-3 px-4 text-[#9CA3AF] whitespace-nowrap">
                        {entry.gateName}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#9CA3AF] whitespace-nowrap">
                        {formatArabicTime(entry.timestamp)}
                      </td>
                      <td className="py-3 px-6 font-mono tabular-nums text-emerald-400 font-semibold text-left whitespace-nowrap">
                        +{entry.peopleCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
