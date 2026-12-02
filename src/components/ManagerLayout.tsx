import React from 'react';
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Monitor,
  QrCode,
  ScanLine,
  SlidersHorizontal,
} from 'lucide-react';
import type { ManagerView } from '../types';
import { useHadir } from '../context/HadirContext';
import { BrandMark } from './BrandMark';

interface ManagerLayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: ManagerView;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'لوحة التحكم', mobileLabel: 'الرئيسية', icon: LayoutDashboard },
  { id: 'security-scanner', label: 'ماسح QR الموحد', mobileLabel: 'الماسح', icon: ScanLine },
  { id: 'qr-invite', label: 'رمز الدعوة QR', mobileLabel: 'رمز QR', icon: QrCode },
  { id: 'security-monitor', label: 'شاشة المراقبة', mobileLabel: 'المراقبة', icon: Monitor },
  { id: 'attendance-log', label: 'سجل الحضور', mobileLabel: 'السجل', icon: ClipboardList },
];

const VIEW_TITLES: Record<ManagerView, string> = {
  dashboard: 'لوحة التحكم',
  'qr-invite': 'رمز الدعوة الموحد (QR)',
  'attendance-log': 'سجل عمليات الحضور',
  'security-scanner': 'ماسح رمز QR الموحد',
  'security-monitor': 'شاشة مراقبة الأمن',
};

export function ManagerLayout({ children }: ManagerLayoutProps) {
  const {
    currentUser,
    activeManagerView,
    setActiveManagerView,
    event,
    metrics,
    openEventModal,
    logout,
  } = useHadir();

  return (
    <div className="min-h-[100dvh] bg-[#0A0B0D] text-[#F1F3F5] flex flex-col lg:flex-row">
      {/* Compact Non-Sticky Mobile Header (keeps fixed surface under 10% of viewport height) */}
      <header className="no-print lg:hidden pt-safe px-4 py-2.5 bg-[#101216] border-b border-[#22262F] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark compact />
          <span className="text-[#3E4452]" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-semibold text-[#D1D5DB] truncate">
            {VIEW_TITLES[activeManagerView]}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span
            className={`text-xs font-mono tabular-nums font-semibold ml-1.5 ${
              metrics.isFull
                ? 'text-red-400'
                : metrics.isAtWarning
                  ? 'text-amber-400'
                  : 'text-emerald-400'
            }`}
          >
            {metrics.currentAttendance}/{metrics.maxCapacity}
          </span>
          <button
            type="button"
            onClick={openEventModal}
            className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-[#D1D5DB] hover:text-white hover:bg-[#1B1F27] active:bg-[#232833] transition-colors"
            aria-label="إدارة المناسبة"
            title="إدارة المناسبة"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={logout}
            className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-[#D1D5DB] hover:text-white hover:bg-[#1B1F27] active:bg-[#232833] transition-colors"
            aria-label="تسجيل الخروج"
            title="تسجيل الخروج"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Persistent Desktop Sidebar */}
      <aside
        className="no-print hidden lg:flex sticky top-0 right-0 z-20 h-screen w-[264px] shrink-0 bg-[#101216] border-l border-[#22262F] flex-col"
        aria-label="التنقل الرئيسي"
      >
        <div className="h-16 px-5 border-b border-[#22262F] flex items-center justify-between">
          <BrandMark />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeManagerView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveManagerView(item.id)}
                className={`w-full h-11 px-3.5 rounded-md flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1B1F28] text-white border border-[#2D3340]'
                    : 'text-[#9CA3AF] hover:text-white hover:bg-[#161920] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-red-500' : 'text-[#7A8291]'}`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-[#1E222B]">
            <button
              type="button"
              onClick={openEventModal}
              className="w-full h-11 px-3.5 rounded-md flex items-center gap-3 text-sm font-medium text-[#D1D5DB] hover:text-white hover:bg-[#161920] transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0 text-[#7A8291]" />
              <span>إدارة المناسبة</span>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-[#22262F] space-y-4">
          <div className="space-y-1 text-xs">
            <p className="font-medium text-white truncate">{currentUser?.fullName}</p>
            <p className="text-[#8B93A1] truncate">
              {currentUser?.roleLabel} · نسخة تجريبية
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full h-10 px-3.5 rounded-md border border-[#2A2F3A] text-sm font-medium text-[#D1D5DB] hover:text-white hover:bg-[#1A1D24] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Contextual Header */}
        <header className="no-print hidden lg:flex h-16 px-8 bg-[#0D0F13] border-b border-[#22262F] items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 text-sm min-w-0">
            <span className="text-[#8B93A1] whitespace-nowrap shrink-0">حاضر</span>
            <span className="text-[#4B5262]" aria-hidden="true">
              /
            </span>
            <span className="font-semibold text-white whitespace-nowrap shrink-0">
              {VIEW_TITLES[activeManagerView]}
            </span>
            <span className="text-[#4B5262] mx-1" aria-hidden="true">
              ·
            </span>
            <span className="text-[#9CA3AF] truncate">{event.name}</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="text-xs text-[#8B93A1] whitespace-nowrap">
              المرحلة الأولى — بيانات تجريبية (قبل ربط Firebase)
            </span>
            <button
              type="button"
              onClick={openEventModal}
              className="h-9 px-4 rounded-md bg-[#181B22] hover:bg-[#222630] border border-[#2C313C] text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              إدارة المناسبة
            </button>
          </div>
        </header>

        {/* Page Viewport — Extra bottom padding on mobile for Fixed Bottom Tab Bar */}
        <main className="flex-1 px-4 pt-4 pb-24 sm:px-6 sm:pt-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Fixed Mobile Thumb-Zone Bottom Tab Bar */}
      <nav
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#101216]/95 backdrop-blur-md border-t border-[#242832] pb-safe"
        aria-label="التنقل السفلي للجوال"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeManagerView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveManagerView(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors active:scale-95 ${
                  isActive ? 'text-white' : 'text-[#8B93A1] hover:text-[#D1D5DB]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${isActive ? 'text-red-500' : 'text-current'}`}
                />
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
