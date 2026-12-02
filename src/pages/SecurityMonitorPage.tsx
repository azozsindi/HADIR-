import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  LogOut,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useHadir } from '../context/HadirContext';
import { formatArabicTime } from '../services/dataService';
import { securityAudio } from '../services/alarmAudio';
import { BrandMark } from '../components/BrandMark';
import { OccupancyBar } from '../components/OccupancyBar';

interface SecurityMonitorPageProps {
  onBack?: () => void;
  backLabel?: string;
}

export function SecurityMonitorPage({ onBack, backLabel }: SecurityMonitorPageProps) {
  const { event, logs, metrics, logout } = useHadir();
  const [alarmPlaying, setAlarmPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clockText, setClockText] = useState(() => formatArabicTime(new Date().toISOString()));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(formatArabicTime(new Date().toISOString()));
    }, 1000);
    return () => {
      window.clearInterval(timer);
      securityAudio.stopAlarm();
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleAlarmTest = () => {
    if (alarmPlaying) {
      securityAudio.stopAlarm();
      setAlarmPlaying(false);
      return;
    }
    setAlarmPlaying(true);
    securityAudio.playAlarmBurst(() => {
      setAlarmPlaying(false);
    });
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in certain embedded frames; fail silently
    }
  };

  const latestEntries = logs.slice(0, 5);

  const counterBorderClass = metrics.isFull
    ? 'border-red-600 bg-[#1A0D10]'
    : metrics.isAtWarning
      ? 'border-amber-500/80 bg-[#18140C]'
      : 'border-[#252A34] bg-[#121418]';

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        metrics.isFull ? 'bg-[#120709]' : 'bg-[#0A0B0D]'
      } text-[#F1F3F5]`}
    >
      {/* Clean Standalone Monitor Top Bar */}
      <header className="h-16 px-4 sm:px-8 bg-[#0E1014] border-b border-[#22262F] flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <BrandMark compact />
          <span className="hidden md:inline text-[#3F4554]" aria-hidden="true">
            /
          </span>
          <span className="hidden md:inline text-sm font-medium text-[#D1D5DB] truncate">
            شاشة مراقبة الأمن · {event.name}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden sm:inline font-mono tabular-nums text-xs text-[#9CA3AF] ml-2">
            {clockText}
          </span>

          <button
            type="button"
            onClick={handleToggleAlarmTest}
            className={`h-10 px-4 rounded-md text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              alarmPlaying
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-[#1A1D24] hover:bg-[#232833] border border-[#2F3542] text-white'
            }`}
          >
            {alarmPlaying ? (
              <>
                <VolumeX className="w-4 h-4" />
                <span>إيقاف الإنذار</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-red-400" />
                <span>تجربة صوت الإنذار</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="hidden sm:inline-flex h-10 w-10 rounded-md border border-[#2C313C] items-center justify-center text-[#D1D5DB] hover:text-white hover:bg-[#1B1F27] transition-colors shrink-0"
            aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'عرض بملء الشاشة'}
            title={isFullscreen ? 'إنهاء ملء الشاشة' : 'عرض بملء الشاشة'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {onBack ? (
            <button
              type="button"
              onClick={() => {
                securityAudio.stopAlarm();
                onBack();
              }}
              className="h-10 px-3.5 rounded-md border border-[#2C313C] text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#1B1F27] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowRight className="w-4 h-4" />
              <span>{backLabel ?? 'عودة'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={logout}
              className="h-10 px-3.5 rounded-md border border-[#2C313C] text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#1B1F27] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Monitoring Canvas */}
      <main className="flex-1 p-4 sm:p-6 lg:p-10 max-w-6xl w-full mx-auto flex flex-col justify-center gap-6">
        {/* Full Red 100% Alarm Banner */}
        {metrics.isFull && (
          <div
            role="alert"
            className="p-5 rounded-lg bg-red-600 text-white border border-red-400 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <AlertOctagon className="w-8 h-8 shrink-0" />
              <div>
                <p className="text-lg sm:text-xl font-bold">
                  إنذار أحمر: القاعة ممتلئة بالكامل (100%)
                </p>
                <p className="text-sm text-red-100 mt-0.5">
                  تم إيقاف قبول أي عمليات دخول جديدة عبر جميع البوابات لحين توجيه مدير القاعة.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleAlarmTest}
              className="h-11 px-5 rounded-md bg-white text-red-700 hover:bg-red-50 font-bold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              {alarmPlaying ? 'إيقاف صوت الإنذار' : 'تشغيل صوت الإنذار'}
            </button>
          </div>
        )}

        {/* 90% Visual Warning Banner */}
        {metrics.isAtWarning && (
          <div
            role="status"
            className="p-5 rounded-lg bg-amber-950/60 border border-amber-500 text-amber-100 flex items-center gap-3.5"
          >
            <AlertTriangle className="w-7 h-7 text-amber-400 shrink-0" />
            <div>
              <p className="text-base sm:text-lg font-bold text-amber-200">
                تحذير مرئي: تم الوصول إلى {metrics.occupancyPercent}% من الطاقة الاستيعابية (تجاوز 90%)
              </p>
              <p className="text-sm text-amber-200/85 mt-0.5">
                يرجى الاستعداد لتنظيم البوابات — المتبقي {metrics.remainingCapacity} شخص فقط قبل بلوغ الحد الأقصى.
              </p>
            </div>
          </div>
        )}

        {/* Primary Focal Anchor: Giant Attendance Counter */}
        <section
          className={`rounded-lg border p-6 sm:p-10 space-y-8 transition-colors ${counterBorderClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="space-y-1">
              <p className="text-xs text-[#9CA3AF]">
                {event.venue} · بيانات تجريبية (المرحلة الأولى)
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-white">{event.name}</h1>
            </div>

            <div className="inline-flex items-center gap-2 text-sm font-semibold">
              {metrics.isFull ? (
                <>
                  <AlertOctagon className="w-5 h-5 text-red-500" />
                  <span className="text-red-400">حالة الإنذار (100%)</span>
                </>
              ) : metrics.isAtWarning ? (
                <>
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  <span className="text-amber-400">حالة التحذير (90%+)</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span className="text-emerald-400">حالة طبيعية</span>
                </>
              )}
            </div>
          </div>

          {/* Massive Counter & Secondary Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 text-center lg:text-right space-y-2">
              <p className="text-sm font-medium text-[#9CA3AF]">الحضور الحالي داخل القاعة</p>
              <p
                className={`font-mono tabular-nums font-bold leading-none tracking-tight ${
                  metrics.isFull
                    ? 'text-red-500'
                    : metrics.isAtWarning
                      ? 'text-amber-400'
                      : 'text-white'
                }`}
                style={{ fontSize: 'clamp(4.5rem, 11vw, 8.5rem)' }}
              >
                {metrics.currentAttendance}
              </p>
            </div>

            <div className="lg:col-span-6 grid grid-cols-3 gap-4 border-t lg:border-t-0 lg:border-r border-white/10 pt-6 lg:pt-0 lg:pr-8">
              <div className="space-y-1.5">
                <p className="text-xs text-[#9CA3AF]">الحد الأقصى</p>
                <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-white">
                  {metrics.maxCapacity}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs text-[#9CA3AF]">العدد المتبقي</p>
                <p
                  className={`text-3xl sm:text-4xl font-bold font-mono tabular-nums ${
                    metrics.isFull
                      ? 'text-red-500'
                      : metrics.isAtWarning
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                  }`}
                >
                  {metrics.remainingCapacity}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs text-[#9CA3AF]">نسبة الإشغال</p>
                <p
                  className={`text-3xl sm:text-4xl font-bold font-mono tabular-nums ${
                    metrics.isFull
                      ? 'text-red-500'
                      : metrics.isAtWarning
                        ? 'text-amber-400'
                        : 'text-white'
                  }`}
                >
                  {metrics.occupancyPercent}%
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <OccupancyBar metrics={metrics} large />
          </div>
        </section>

        {/* Live Gate Feed (Compact Summary) */}
        <section className="bg-[#121418] border border-[#242832] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-white">آخر عمليات الدخول المسجلة</h2>
            <span className="text-xs font-mono tabular-nums text-[#8B93A1]">
              إجمالي العمليات: {metrics.totalOperations}
            </span>
          </div>

          {latestEntries.length === 0 ? (
            <p className="text-xs text-[#8B93A1] py-2">لا توجد عمليات مسجلة حالياً.</p>
          ) : (
            <div className="divide-y divide-[#1E222B]">
              {latestEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono tabular-nums font-semibold text-white">
                      {entry.operationNumber}
                    </span>
                    <span className="text-[#4B5262]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#D1D5DB] truncate">{entry.officerName}</span>
                    <span className="hidden sm:inline text-[#4B5262]" aria-hidden="true">
                      ·
                    </span>
                    <span className="hidden sm:inline text-[#8B93A1] truncate">
                      {entry.gateName}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 font-mono tabular-nums shrink-0">
                    <span className="text-[#9CA3AF]">{formatArabicTime(entry.timestamp)}</span>
                    <span className="text-emerald-400 font-semibold">+{entry.peopleCount}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
