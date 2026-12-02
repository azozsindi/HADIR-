import { AlertOctagon, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { OccupancyMetrics } from '../types';

interface OccupancyBarProps {
  metrics: OccupancyMetrics;
  large?: boolean;
}

export function OccupancyBar({ metrics, large = false }: OccupancyBarProps) {
  const barColor =
    metrics.capacityLevel === 'full'
      ? 'bg-red-600'
      : metrics.capacityLevel === 'warning'
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  const statusTextColor =
    metrics.capacityLevel === 'full'
      ? 'text-red-400'
      : metrics.capacityLevel === 'warning'
        ? 'text-amber-400'
        : 'text-emerald-400';

  const statusLabel =
    metrics.capacityLevel === 'full'
      ? 'القاعة مكتملة (100%) — الدخول موقوف'
      : metrics.capacityLevel === 'warning'
        ? 'تحذير اقتراب الامتلاء (تجاوز 90%)'
        : 'الوضع طبيعي — الدخول متاح';

  const StatusIcon =
    metrics.capacityLevel === 'full'
      ? AlertOctagon
      : metrics.capacityLevel === 'warning'
        ? AlertTriangle
        : CheckCircle2;

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className={`inline-flex items-center gap-2 font-medium ${statusTextColor}`}>
          <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusLabel}</span>
        </div>
        <div className="font-mono tabular-nums text-sm text-[#D1D5DB]">
          <span className="font-semibold text-white">{metrics.occupancyPercent}%</span>
          <span className="mx-2 text-[#525866]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#9CA3AF]">
            {metrics.currentAttendance} / {metrics.maxCapacity}
          </span>
        </div>
      </div>

      {/* Progress Track with 90% Threshold Marker */}
      <div
        className={`relative w-full overflow-hidden rounded-md bg-[#1C2028] border border-[#2A2F3A] ${
          large ? 'h-5' : 'h-3'
        }`}
        role="progressbar"
        aria-valuenow={metrics.occupancyPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="نسبة إشغال القاعة"
      >
        <div
          className={`h-full transition-all duration-300 ease-out ${barColor}`}
          style={{ width: `${Math.min(100, metrics.occupancyPercent)}%` }}
        />
        {/* 90% threshold indicator line (positioned from start in RTL -> 90% from right) */}
        <div
          className="absolute top-0 bottom-0 w-px bg-amber-400/70"
          style={{ insetInlineStart: '90%' }}
          title="حد التحذير 90%"
          aria-hidden="true"
        />
      </div>

      <div className="flex items-center justify-between text-xs text-[#8B93A1] font-mono tabular-nums">
        <span>0%</span>
        <span>حد التنبيه 90%</span>
        <span>الحد الأقصى 100%</span>
      </div>
    </div>
  );
}
