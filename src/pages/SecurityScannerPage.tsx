import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  AlertOctagon,
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  Monitor,
  QrCode,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useHadir } from '../context/HadirContext';
import type { CheckInAttemptResult } from '../types';
import { formatArabicTime } from '../services/dataService';
import { securityAudio } from '../services/alarmAudio';
import { BrandMark } from '../components/BrandMark';
import { ConfirmCheckInModal } from '../components/ConfirmCheckInModal';

interface SecurityScannerPageProps {
  embedded?: boolean;
  onOpenMonitor?: () => void;
}

export function SecurityScannerPage({
  embedded = false,
  onOpenMonitor,
}: SecurityScannerPageProps) {
  const {
    currentUser,
    event,
    logs,
    metrics,
    totalQrScans,
    sessionScanCount,
    myTotalScans,
    validateUnifiedQr,
    confirmSingleCheckIn,
    clearLogsToZero,
    logout,
  } = useHadir();

  const [scannerActive, setScannerActive] = useState(false);
  const [cameraMode, setCameraMode] = useState<'idle' | 'live' | 'simulated'>('idle');
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<CheckInAttemptResult | null>(null);
  const [lastResultTime, setLastResultTime] = useState<string | null>(null);
  const [showQrPreview, setShowQrPreview] = useState(false);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string>('');
  const [confirmZeroReset, setConfirmZeroReset] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingTokenRef = useRef<string | null>(null);
  const scanCooldownUntilRef = useRef<number>(0);

  useEffect(() => {
    pendingTokenRef.current = pendingToken;
  }, [pendingToken]);

  useEffect(() => {
    if (!showQrPreview) return;
    let active = true;
    QRCode.toDataURL(event.unifiedQrCode, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: '#090A0C', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrPreviewUrl(url);
      })
      .catch(() => {
        if (active) setQrPreviewUrl('');
      });
    return () => {
      active = false;
    };
  }, [showQrPreview, event.unifiedQrCode]);

  const stopCameraTracks = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleDetectedToken = useCallback(
    (rawToken: string, fromCamera = false) => {
      if (pendingTokenRef.current) return;
      if (fromCamera && Date.now() < scanCooldownUntilRef.current) return;

      const trimmed = rawToken.trim();
      if (!trimmed) return;

      const isValid = validateUnifiedQr(trimmed);
      if (!isValid) {
        if (fromCamera) {
          scanCooldownUntilRef.current = Date.now() + 1800;
        }
        securityAudio.playRejectTone();
        setLastResult({
          success: false,
          code: 'INVALID_QR',
          message: 'رمز QR المقروء غير مطابق لرمز الدعوة الموحد لهذه المناسبة.',
        });
        setLastResultTime(new Date().toISOString());
        return;
      }

      // Open confirmation modal (never count before explicit confirmation)
      setPendingToken(trimmed);
    },
    [validateUnifiedQr]
  );

  const scanFrameLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA && !pendingTokenRef.current) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (decoded?.data) {
          handleDetectedToken(decoded.data, true);
        }
      }
    }

    rafRef.current = requestAnimationFrame(scanFrameLoop);
  }, [handleDetectedToken]);

  const startScanner = async () => {
    setScannerActive(true);
    setCameraNotice(null);

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        streamRef.current = stream;
        setCameraMode('live');
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          rafRef.current = requestAnimationFrame(scanFrameLoop);
        }
        return;
      } catch {
        setCameraMode('simulated');
        setCameraNotice(
          'تعذر الوصول إلى الكاميرا الحقيقية في هذا المتصفح. تم تفعيل وضع الماسح التجريبي لاختبار قراءة QR الموحد.'
        );
        return;
      }
    }

    setCameraMode('simulated');
    setCameraNotice(
      'الكاميرا غير متاحة على هذا الجهاز. يمكنك استخدام أزرار المحاكاة أدناه لتجربة عملية المسح والتأكيد.'
    );
  };

  const stopScanner = () => {
    stopCameraTracks();
    setScannerActive(false);
    setCameraMode('idle');
    setCameraNotice(null);
  };

  useEffect(() => {
    return () => {
      stopCameraTracks();
    };
  }, [stopCameraTracks]);

  const handleConfirmEntry = () => {
    if (!pendingToken) return;
    const result = confirmSingleCheckIn(pendingToken);
    setLastResult(result);
    setLastResultTime(new Date().toISOString());
    setPendingToken(null);
    // 1.5s cooldown so the same QR held in front of a live camera does not double-trigger instantly
    scanCooldownUntilRef.current = Date.now() + 1500;
  };

  const handleCancelEntry = () => {
    setPendingToken(null);
    scanCooldownUntilRef.current = Date.now() + 1500;
    setLastResult({
      success: false,
      code: 'CANCELLED',
      message: 'تم إلغاء عملية الدخول من قبل موظف الأمن. لم يُحتسب أي شخص في العداد.',
    });
    setLastResultTime(new Date().toISOString());
  };

  const handleZeroReset = () => {
    if (!confirmZeroReset) {
      setConfirmZeroReset(true);
      window.setTimeout(() => setConfirmZeroReset(false), 4000);
      return;
    }
    clearLogsToZero();
    setLastResult(null);
    setLastResultTime(null);
    setConfirmZeroReset(false);
  };

  const officerName = currentUser?.fullName ?? 'موظف الأمن';
  const gateName = currentUser?.gateName ?? 'البوابة الرئيسية (أ)';
  const recentScans = logs.slice(0, 6);

  const scannerBody = (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Unified QR Scan Counter Panel */}
      <section className="bg-[#121418] border border-[#242832] rounded-lg p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[#8B93A1]">رمز QR واحد موحد · {gateName}</p>
            <h1 className="text-lg sm:text-xl font-bold text-white truncate mt-0.5">
              {event.name}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowQrPreview((prev) => !prev)}
              className="h-9 px-3 rounded-md bg-[#1A1D24] hover:bg-[#232833] border border-[#2E3440] text-xs font-medium text-[#E5E7EB] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {showQrPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showQrPreview ? 'إخفاء الـ QR' : 'عرض الـ QR الموحد'}</span>
            </button>

            <button
              type="button"
              onClick={handleZeroReset}
              className={`h-9 px-3 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                confirmZeroReset
                  ? 'bg-red-600/20 border border-red-500/70 text-red-200 hover:bg-red-600/30'
                  : 'border border-[#2C313C] text-[#9CA3AF] hover:text-white hover:bg-[#1A1D24]'
              }`}
              title="تصفير العداد للبدء من الصفر عند تجربة المسح المتكرر"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{confirmZeroReset ? 'تأكيد التصفير إلى 0' : 'ابدأ العداد من 0'}</span>
            </button>
          </div>
        </div>

        {/* 3-Column Live Scan Counter Readout */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#22262F]">
          <div className="space-y-1">
            <p className="text-xs text-[#8B93A1]">عدد مرات مسحك للـ QR (الآن)</p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-emerald-400">
                {sessionScanCount}
              </span>
              <span className="text-xs text-[#9CA3AF]">مرة في هذه الجلسة</span>
            </div>
            <p className="text-xs text-[#8B93A1] font-mono tabular-nums">
              إجمالي مسحات حسابك: {myTotalScans}
            </p>
          </div>

          <div className="space-y-1 sm:border-r sm:border-[#22262F] sm:pr-4">
            <p className="text-xs text-[#8B93A1]">إجمالي مرات مسح هذا الـ QR</p>
            <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
              <span
                className={`text-3xl font-bold ${
                  metrics.isFull
                    ? 'text-red-500'
                    : metrics.isAtWarning
                      ? 'text-amber-400'
                      : 'text-white'
                }`}
              >
                {totalQrScans}
              </span>
              <span className="text-base text-[#646C7A]">/</span>
              <span className="text-lg font-semibold text-[#9CA3AF]">{metrics.maxCapacity}</span>
            </div>
            <p className="text-xs text-[#8B93A1]">كل مسحة مؤكدة = شخص واحد</p>
          </div>

          <div className="space-y-1 sm:border-r sm:border-[#22262F] sm:pr-4">
            <p className="text-xs text-[#8B93A1]">المتبقي من الطاقة الاستيعابية</p>
            <div className="flex items-baseline gap-2 font-mono tabular-nums">
              <span
                className={`text-3xl font-bold ${
                  metrics.isFull
                    ? 'text-red-500'
                    : metrics.isAtWarning
                      ? 'text-amber-400'
                      : 'text-white'
                }`}
              >
                {metrics.remainingCapacity}
              </span>
              <span className="text-xs text-[#9CA3AF]">({metrics.occupancyPercent}%)</span>
            </div>
            <p className="text-xs text-[#8B93A1]">
              {metrics.isFull
                ? 'القاعة ممتلئة بالكامل'
                : metrics.isAtWarning
                  ? 'تحذير: تجاوز 90%'
                  : 'الدخول متاح'}
            </p>
          </div>
        </div>

        {/* Optional Inline Unified QR Preview */}
        {showQrPreview && (
          <div className="pt-4 border-t border-[#22262F] flex flex-col sm:flex-row items-center gap-5">
            <div className="p-3 bg-white rounded-md shrink-0">
              {qrPreviewUrl ? (
                <img
                  src={qrPreviewUrl}
                  alt="رمز QR الموحد للمناسبة"
                  className="w-36 h-36 object-contain"
                />
              ) : (
                <div className="w-36 h-36 flex items-center justify-center text-xs text-neutral-600">
                  جاري التحميل...
                </div>
              )}
            </div>
            <div className="space-y-1.5 text-center sm:text-right">
              <p className="text-sm font-semibold text-white">هذا هو رمز الـ QR الموحد الوحيد للمناسبة</p>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                في كل مرة تقوم بمسح هذا الرمز وتأكيد الدخول، يزيد العداد أعلاه بمقدار (+1) ويُسجَّل
                في سجل المسحات فوراً.
              </p>
              <p className="font-mono text-xs text-[#D1D5DB] pt-1" dir="ltr">
                {event.unifiedQrCode}
              </p>
            </div>
          </div>
        )}

        {/* Capacity Warning Line */}
        {(metrics.isFull || metrics.isAtWarning) && (
          <div
            className={`pt-3 border-t border-[#22262F] flex items-center gap-2 text-xs font-semibold ${
              metrics.isFull ? 'text-red-300' : 'text-amber-300'
            }`}
          >
            {metrics.isFull ? (
              <>
                <AlertOctagon className="w-4 h-4 text-red-500 shrink-0" />
                <span>القاعة مكتملة (100%) — تم إيقاف تسجيل أي مسحات دخول جديدة</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  تحذير اقتراب الامتلاء (تجاوز 90%) — متبقي {metrics.remainingCapacity} فقط
                </span>
              </>
            )}
          </div>
        )}
      </section>

      {/* Scanner Viewport Panel */}
      <section className="bg-[#121418] border border-[#242832] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#22262F] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">ماسح رمز الدعوة الموحد (QR)</h2>
            <p className="text-xs text-[#8B93A1] mt-0.5">
              امسح نفس الرمز الموحد مع كل ضيف لتسجيل المسحة وتحديث عداد المسحات مباشرة
            </p>
          </div>

          <button
            type="button"
            onClick={scannerActive ? stopScanner : startScanner}
            className={`h-11 px-5 rounded-md font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              scannerActive
                ? 'bg-[#1F242E] hover:bg-[#2A303D] border border-[#353C4B] text-white'
                : metrics.isFull
                  ? 'bg-red-700 hover:bg-red-600 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {scannerActive ? (
              <>
                <CameraOff className="w-4 h-4" />
                <span>إيقاف الماسح</span>
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" />
                <span>تشغيل الماسح</span>
              </>
            )}
          </button>
        </div>

        {/* Camera Display Area */}
        <div className="p-5 space-y-4">
          <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] rounded-lg bg-[#08090B] border border-[#252933] overflow-hidden flex items-center justify-center">
            <canvas ref={canvasRef} className="hidden" />

            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${
                cameraMode === 'live' ? 'block' : 'hidden'
              }`}
            />

            {!scannerActive && (
              <div className="text-center p-6 space-y-4 max-w-sm">
                <div className="w-16 h-16 mx-auto rounded-lg bg-[#121418] border border-[#262B35] flex items-center justify-center">
                  <QrCode className="w-8 h-8 text-[#8B93A1]" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-white">الماسح متوقف حالياً</p>
                  <p className="text-xs text-[#8B93A1] leading-relaxed">
                    اضغط «تشغيل الماسح» لقراءة رمز QR الموحد ومتابعة عدد مرات مسحه لحظياً.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startScanner}
                  className="h-11 px-6 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  تشغيل الماسح الآن
                </button>
              </div>
            )}

            {scannerActive && (
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                {cameraMode === 'simulated' && (
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0%,rgba(8,9,11,0.92)_75%)]" />
                )}

                <div className="relative w-52 h-52 sm:w-60 sm:h-60">
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-2 border-r-2 border-emerald-400" />
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 border-emerald-400" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 border-emerald-400" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-2 border-l-2 border-emerald-400" />

                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 gap-2">
                    <p className="text-xs font-medium text-white bg-black/75 px-3 py-1.5 rounded">
                      {cameraMode === 'live'
                        ? 'بانتظار قراءة رمز QR الموحد...'
                        : 'وضع المسح التجريبي جاهز'}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-emerald-300 bg-black/75 px-2.5 py-1 rounded">
                      تم المسح {totalQrScans} مرة
                    </p>
                  </div>
                </div>
              </div>
            )}

            {metrics.isFull && scannerActive && (
              <div className="absolute inset-x-0 bottom-0 p-3 bg-red-950/90 border-t border-red-600 text-center">
                <p className="text-xs font-semibold text-red-100">
                  تحذير أمني: القاعة وصلت إلى 100% — سيتم رفض أي محاولة تسجيل دخول جديدة
                </p>
              </div>
            )}
          </div>

          {cameraNotice && (
            <p className="text-xs text-[#9CA3AF] leading-relaxed">{cameraNotice}</p>
          )}

          {scannerActive && (
            <div className="pt-3 border-t border-[#22262F] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B93A1]">
                <span>تجربة مسح الرمز الموحد (يزيد العداد في كل تأكيد)</span>
                <span className="font-mono text-[#9CA3AF]" dir="ltr">
                  {event.unifiedQrCode}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleDetectedToken(event.unifiedQrCode, false)}
                  className="h-12 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4 shrink-0" />
                  <span>مسح QR الموحد (المسحة #{totalQrScans + 1})</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDetectedToken('INVALID-QR-TOKEN-999', false)}
                  className="h-12 px-4 rounded-md bg-[#1A1D24] hover:bg-[#232833] border border-[#2F3542] text-[#E5E7EB] font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                  <span>محاكاة رمز غير صالح</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Operation Outcome Display */}
      <section
        aria-live="polite"
        className={`rounded-lg border p-5 ${
          !lastResult
            ? 'bg-[#121418] border-[#242832]'
            : lastResult.success
              ? 'bg-emerald-950/35 border-emerald-600/70'
              : lastResult.code === 'CANCELLED'
                ? 'bg-[#15181F] border-[#323846]'
                : 'bg-red-950/45 border-red-600/80'
        }`}
      >
        {!lastResult ? (
          <div className="flex items-center justify-between gap-4 text-sm text-[#8B93A1]">
            <span>عند كل مسح للرمز الموحد وتأكيده، ستظهر النتيجة والعدد المحدّث هنا فوراً.</span>
            <span className="font-mono text-xs tabular-nums">المسحات: {totalQrScans}</span>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              {lastResult.success ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              ) : lastResult.code === 'CANCELLED' ? (
                <XCircle className="w-6 h-6 text-[#9CA3AF] shrink-0 mt-0.5" />
              ) : (
                <AlertOctagon className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
              )}

              <div className="space-y-1">
                <p
                  className={`text-sm font-bold ${
                    lastResult.success
                      ? 'text-emerald-200'
                      : lastResult.code === 'CANCELLED'
                        ? 'text-white'
                        : 'text-red-200'
                  }`}
                >
                  {lastResult.success
                    ? `تم تسجيل المسحة رقم #${totalQrScans} بنجاح (مسحاتك الآن: ${sessionScanCount})`
                    : lastResult.code === 'CAPACITY_FULL'
                      ? 'عملية مرفوضة — القاعة ممتلئة 100%'
                      : lastResult.code === 'INVALID_QR'
                        ? 'رمز غير معتمد'
                        : 'تم إلغاء العملية'}
                </p>
                <p className="text-sm text-[#D1D5DB]">{lastResult.message}</p>
                {lastResult.entry && (
                  <p className="text-xs font-mono tabular-nums text-emerald-300/90 pt-1">
                    رقم العملية: {lastResult.entry.operationNumber} · إجمالي مسح الـ QR:{' '}
                    {totalQrScans} / {metrics.maxCapacity}
                  </p>
                )}
              </div>
            </div>

            {lastResultTime && (
              <span className="text-xs font-mono tabular-nums text-[#8B93A1] shrink-0">
                {formatArabicTime(lastResultTime)}
              </span>
            )}
          </div>
        )}
      </section>

      {/* Live Scan History for this Single Unified QR */}
      <section className="bg-[#121418] border border-[#242832] rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-white">آخر مرات مسح رمز QR الموحد</h2>
          <span className="text-xs font-mono tabular-nums text-[#8B93A1]">
            المجموع: {totalQrScans} مرة
          </span>
        </div>

        {recentScans.length === 0 ? (
          <p className="text-xs text-[#8B93A1] py-2">
            العداد عند 0 حالياً — امسح الرمز الموحد أعلاه لتسجيل المسحة رقم #1.
          </p>
        ) : (
          <div className="divide-y divide-[#1E222B]">
            {recentScans.map((entry, idx) => {
              const scanIndex = totalQrScans - idx;
              return (
                <div
                  key={entry.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono tabular-nums font-bold text-emerald-400">
                      #{scanIndex}
                    </span>
                    <span className="font-mono tabular-nums text-white">
                      {entry.operationNumber}
                    </span>
                    <span className="text-[#4B5262]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#D1D5DB] truncate">{entry.officerName}</span>
                  </div>
                  <span className="font-mono tabular-nums text-[#9CA3AF] shrink-0">
                    {formatArabicTime(entry.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Confirmation Modal (1 Person Check-In) */}
      <ConfirmCheckInModal
        isOpen={pendingToken !== null}
        scannedToken={pendingToken ?? ''}
        event={event}
        metrics={metrics}
        totalQrScans={totalQrScans}
        sessionScanCount={sessionScanCount}
        officerName={officerName}
        onConfirm={handleConfirmEntry}
        onCancel={handleCancelEntry}
      />
    </div>
  );

  if (embedded) {
    return scannerBody;
  }

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F1F3F5] flex flex-col">
      <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-[#101216] border-b border-[#22262F] flex items-center justify-between gap-4">
        <BrandMark compact />

        <div className="hidden sm:flex items-center gap-2 text-xs text-[#9CA3AF]">
          <span className="font-medium text-white">{officerName}</span>
          <span aria-hidden="true">·</span>
          <span>{gateName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-emerald-400">
            مسحاتك: {sessionScanCount}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenMonitor && (
            <button
              type="button"
              onClick={onOpenMonitor}
              className="h-9 px-3 rounded-md border border-[#2C313C] text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#1B1F27] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">شاشة المراقبة</span>
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="h-9 px-3 rounded-md border border-[#2C313C] text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#1B1F27] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6">{scannerBody}</main>
    </div>
  );
}
