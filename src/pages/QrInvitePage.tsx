import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Printer, ScanLine, ShieldCheck } from 'lucide-react';
import { useHadir } from '../context/HadirContext';
import { formatArabicTime } from '../services/dataService';

export function QrInvitePage() {
  const {
    event,
    metrics,
    totalQrScans,
    sessionScanCount,
    lastScanTimestamp,
    setActiveManagerView,
  } = useHadir();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(event.unifiedQrCode, {
      width: 640,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#090A0C',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [event.unifiedQrCode]);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyToken = async () => {
    try {
      await navigator.clipboard.writeText(event.unifiedQrCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  };

  /**
   * Composes a crisp printable high-resolution PNG card containing the
   * HADIR header, event title, venue, unified QR code, and verification code.
   */
  const handleDownloadPng = async () => {
    if (!qrDataUrl || downloading) return;
    setDownloading(true);

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 1280;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // White card background for crisp printing & scanning
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Top dark security header band
      ctx.fillStyle = '#111318';
      ctx.fillRect(0, 0, canvas.width, 160);

      // Brand Title
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 44px "IBM Plex Sans Arabic", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HADIR | حاضر', canvas.width / 2, 82);

      ctx.fillStyle = '#9CA3AF';
      ctx.font = '24px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('بطاقة رمز الدخول الموحد للمناسبة', canvas.width / 2, 128);

      // Event Title & Venue
      const displayEventName = event.name || 'دعوة دخول موحدة';
      const venueLine = [event.venue, event.dateLabel].filter(Boolean).join(' · ');

      ctx.fillStyle = '#090A0C';
      ctx.font = 'bold 34px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(displayEventName, canvas.width / 2, 245);

      if (venueLine) {
        ctx.fillStyle = '#4B5563';
        ctx.font = '24px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(venueLine, canvas.width / 2, 295);
      }

      // QR Frame
      const qrImage = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImage.onload = () => resolve();
        qrImage.onerror = () => reject(new Error('QR image load failed'));
        qrImage.src = qrDataUrl;
      });

      const qrSize = 580;
      const qrX = (canvas.width - qrSize) / 2;
      const qrY = 355;

      ctx.strokeStyle = '#D1D5DB';
      ctx.lineWidth = 3;
      ctx.strokeRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48);
      ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);

      // Unified Token Footer
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 24px "IBM Plex Mono", monospace';
      ctx.fillText(event.unifiedQrCode, canvas.width / 2, 1020);

      ctx.fillStyle = '#4B5563';
      ctx.font = '22px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(
        'يُبرز هذا الرمز عند بوابة الدخول لتسجيل دخول شخص واحد في كل عملية',
        canvas.width / 2,
        1095
      );

      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(80, 1155);
      ctx.lineTo(920, 1155);
      ctx.stroke();

      ctx.fillStyle = '#6B7280';
      ctx.font = '20px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('نظام حاضر لإدارة الدخول والطاقة الاستيعابية', canvas.width / 2, 1215);

      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `HADIR-QR-${event.id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Action Header (Hidden during print) */}
      <section className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-white">صفحة رمز الدعوة الموحد (QR)</h1>
          <p className="text-xs sm:text-sm text-[#9CA3AF]">
            رمز واحد معتمد لجميع المدعوين ولكافة بوابات الدخول في هذه المناسبة
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[48px] sm:min-h-[44px] px-4 rounded-lg bg-[#1A1D24] hover:bg-[#232833] active:scale-[0.98] border border-[#2E3440] text-sm font-medium text-white inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4 text-[#9CA3AF] shrink-0" />
            <span>طباعة QR</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={!qrDataUrl || downloading}
            className="min-h-[48px] sm:min-h-[44px] px-5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-50 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{downloading ? 'جاري التجهيز...' : 'تنزيل QR'}</span>
          </button>
        </div>
      </section>

      {/* Main Split: Printable QR Pass + Usage Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Printable Unified QR Invitation Card */}
        <section className="lg:col-span-7 print-only-card bg-white text-[#090A0C] rounded-xl sm:rounded-lg border border-[#2A2F3A] overflow-hidden">
          {/* Card Header Band */}
          <div className="bg-[#111318] text-white px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-base sm:text-lg font-bold tracking-wider">HADIR</span>
              <span className="text-[#555C6B]" aria-hidden="true">
                |
              </span>
              <span className="text-base sm:text-lg font-bold">حاضر</span>
            </div>
            <span className="text-xs text-[#9CA3AF]">دعوة دخول موحدة</span>
          </div>

          {/* Card Content */}
          <div className="p-5 sm:p-10 text-center space-y-5 sm:space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-2xl font-bold text-[#090A0C]">
                {event.name || 'رمز الدخول الموحد'}
              </h2>
              {(event.venue || event.dateLabel) && (
                <p className="text-xs sm:text-sm text-[#4B5563]">
                  {[event.venue, event.dateLabel].filter(Boolean).join(' · ')}
                </p>
              )}
              {event.timeWindow && <p className="text-xs text-[#6B7280]">{event.timeWindow}</p>}
            </div>

            {/* Scannable QR Code Container */}
            <div className="inline-flex flex-col items-center p-4 sm:p-5 rounded-xl border-2 border-[#E5E7EB] bg-white max-w-full">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`رمز QR الموحد لمناسبة ${event.name}`}
                  className="w-52 h-52 sm:w-72 sm:h-72 max-w-full object-contain"
                />
              ) : (
                <div className="w-52 h-52 sm:w-72 sm:h-72 flex items-center justify-center bg-[#F3F4F6] text-xs text-[#6B7280]">
                  جاري توليد رمز QR...
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p
                className="font-mono text-xs sm:text-sm font-semibold tracking-wide text-[#111827] break-all"
                dir="ltr"
              >
                {event.unifiedQrCode}
              </p>
              <p className="text-xs text-[#4B5563] max-w-md mx-auto leading-relaxed">
                يرجى إبراز هذا الرمز لموظف الأمن عند بوابة الدخول. يُستخدم هذا الرمز لتسجيل دخول شخص
                واحد عند كل عملية مسح مؤكدة.
              </p>
            </div>
          </div>

          {/* Print Footer */}
          <div className="px-5 sm:px-6 py-3.5 bg-[#F9FAFB] border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-xs text-[#6B7280]">
            <span>نظام حاضر لإدارة الدخول</span>
            <span className="font-mono tabular-nums shrink-0">
              السعة: {metrics.maxCapacity} شخص
            </span>
          </div>
        </section>

        {/* Live Scan Counter & Operational Notes (Hidden during print) */}
        <aside className="no-print lg:col-span-5 bg-[#121418] border border-[#242832] rounded-lg p-6 space-y-6">
          {/* Live Unified QR Scan Counter */}
          <div className="space-y-3 pb-5 border-b border-[#22262F]">
            <p className="text-xs font-medium text-[#8B93A1]">عداد مسح هذا الـ QR الموحد</p>
            <div className="flex items-baseline justify-between gap-4">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold font-mono tabular-nums text-emerald-400">
                  {totalQrScans}
                </span>
                <span className="text-sm text-[#9CA3AF]">مرة مسح مؤكدة</span>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#9CA3AF]">
                من أصل {metrics.maxCapacity}
              </span>
            </div>
            <p className="text-xs text-[#9CA3AF]">
              مسحاتك في هذه الجلسة:{' '}
              <strong className="font-mono tabular-nums text-white">{sessionScanCount}</strong> مرة ·
              آخر مسح:{' '}
              <span className="font-mono tabular-nums text-[#D1D5DB]">
                {lastScanTimestamp ? formatArabicTime(lastScanTimestamp) : 'لم يتم المسح بعد'}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setActiveManagerView('security-scanner')}
              className="w-full h-11 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <ScanLine className="w-4 h-4 shrink-0" />
              <span>مسح هذا الرمز الآن وتحديث العداد</span>
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>مواصفات الرمز الموحد</span>
            </div>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">
              هذا هو الرمز الوحيد المعتمد للمناسبة. كل مرة يتم فيها مسح هذا الرمز وتأكيد الدخول
              يزيد العداد بمقدار (+1) تلقائياً ويُسجّل في سجل الحضور.
            </p>
          </div>

          <div className="divide-y divide-[#22262F] border-y border-[#22262F] text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <span className="text-[#8B93A1]">نطاق الاستخدام</span>
              <span className="text-white font-medium">رمز واحد لجميع البوابات</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <span className="text-[#8B93A1]">الاحتساب لكل مسح</span>
              <span className="text-emerald-400 font-semibold">شخص واحد بعد التأكيد</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <span className="text-[#8B93A1]">المتبقي من السعة</span>
              <span className="font-mono tabular-nums text-white">
                {metrics.remainingCapacity} مقعد
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#9CA3AF]">معرّف الرمز الموحد</p>
            <div className="flex items-center gap-2">
              <code
                dir="ltr"
                className="flex-1 h-10 px-3 rounded-md bg-[#0A0B0D] border border-[#2A2F3A] text-xs font-mono text-[#E5E7EB] flex items-center truncate"
              >
                {event.unifiedQrCode}
              </code>
              <button
                type="button"
                onClick={handleCopyToken}
                className="h-10 px-3.5 rounded-md bg-[#1B1F27] hover:bg-[#242934] border border-[#2F3542] text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    <span>نسخ</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
