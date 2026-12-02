import React, { useState } from 'react';
import { Eye, EyeOff, Lock, RotateCcw, Shield, User } from 'lucide-react';
import { useHadir } from '../context/HadirContext';
import { BrandMark } from '../components/BrandMark';

export function LoginPage() {
  const { login, hasRegisteredAccount, resetLocalAccount } = useHadir();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmResetAccount, setConfirmResetAccount] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await login(username, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? 'تعذر تسجيل الدخول.');
    }
  };

  const handleResetAccount = () => {
    if (!confirmResetAccount) {
      setConfirmResetAccount(true);
      return;
    }
    resetLocalAccount();
    setUsername('');
    setPassword('');
    setError(null);
    setConfirmResetAccount(false);
  };

  return (
    <div className="min-h-[100dvh] bg-[#0A0B0D] text-[#F1F3F5] flex flex-col">
      {/* Clean Top Bar */}
      <header className="pt-safe h-14 sm:h-16 px-4 sm:px-6 lg:px-10 border-b border-[#1E222B] flex items-center justify-between gap-4">
        <BrandMark />
        <span className="text-xs text-[#8B93A1] whitespace-nowrap">
          نظام إدارة دخول المناسبات
        </span>
      </header>

      {/* Main Centered Auth Workspace */}
      <main className="flex-1 flex items-start sm:items-center justify-center p-4 sm:p-8 lg:p-12 pb-safe">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
          {/* Login / First-Time Single Account Setup Card */}
          <section className="lg:col-span-6 bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg p-5 sm:p-8 flex flex-col justify-between">
            <div className="space-y-5 sm:space-y-6">
              <div className="space-y-2">
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {hasRegisteredAccount ? 'تسجيل الدخول' : 'إعداد حساب النظام'}
                </h1>
                <p className="text-sm text-[#9CA3AF] leading-relaxed">
                  {hasRegisteredAccount
                    ? 'أدخل اسم المستخدم وكلمة المرور المعتمدة للوصول إلى جميع شاشات النظام.'
                    : 'أدخل اسم المستخدم وكلمة المرور التي ترغب باعتمادها كحساب واحد موحد للنظام.'}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-950/50 border border-red-800/70 text-sm text-red-200 leading-relaxed"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                <div className="space-y-2">
                  <label htmlFor="login-username" className="block text-sm font-medium text-[#D1D5DB]">
                    اسم المستخدم
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-[#7A8291] absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="login-username"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      dir="ltr"
                      placeholder="أدخل اسم المستخدم"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full h-12 pr-10 pl-3.5 rounded-lg bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm font-mono text-right focus:border-red-500 focus:outline-none placeholder:text-[#555C6B]"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="login-password" className="block text-sm font-medium text-[#D1D5DB]">
                    كلمة المرور
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-[#7A8291] absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={hasRegisteredAccount ? 'current-password' : 'new-password'}
                      dir="ltr"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-12 pr-10 pl-12 rounded-lg bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm font-mono text-right focus:border-red-500 focus:outline-none placeholder:text-[#555C6B]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="min-w-[44px] min-h-[44px] rounded flex items-center justify-center text-[#8B93A1] hover:text-white absolute top-1/2 -translate-y-1/2 left-0.5"
                      aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-5 rounded-lg bg-red-600 hover:bg-red-500 active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-base sm:text-sm transition-all whitespace-nowrap"
                >
                  {submitting
                    ? 'جاري التحقق...'
                    : hasRegisteredAccount
                      ? 'تسجيل الدخول'
                      : 'اعتماد الحساب وتسجيل الدخول'}
                </button>
              </form>
            </div>

            {hasRegisteredAccount && (
              <div className="pt-5 mt-5 border-t border-[#1E222B] flex items-center justify-between gap-3">
                <span className="text-xs text-[#8B93A1]">تغيير بيانات الحساب المحفوظ؟</span>
                <button
                  type="button"
                  onClick={handleResetAccount}
                  className={`min-h-[36px] px-2.5 rounded text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    confirmResetAccount
                      ? 'text-red-300 bg-red-950/50 border border-red-700/60'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{confirmResetAccount ? 'تأكيد إعادة التهيئة' : 'إعادة تهيئة الحساب'}</span>
                </button>
              </div>
            )}
          </section>

          {/* System Capabilities Overview */}
          <section className="lg:col-span-6 bg-[#101216] border border-[#22262F] rounded-xl sm:rounded-lg p-5 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                <Shield className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
                <span>قواعد نظام حاضر لإدارة الدخول</span>
              </div>

              <div className="divide-y divide-[#1E222B] border-y border-[#1E222B] text-sm">
                <div className="py-3.5 space-y-1">
                  <p className="font-semibold text-white">رمز QR واحد موحّد</p>
                  <p className="text-xs text-[#9CA3AF] leading-relaxed">
                    رمز دعوة واحد فقط للمناسبة بأكملها، ومع كل عملية مسح مؤكدة يظهر لك عدد مرات
                    مسح الرمز لحظياً.
                  </p>
                </div>

                <div className="py-3.5 space-y-1">
                  <p className="font-semibold text-white">حساب واحد يتحكم بكل شيء</p>
                  <p className="text-xs text-[#9CA3AF] leading-relaxed">
                    وصول مباشر من شاشة واحدة إلى لوحة التحكم، ماسح QR، رمز الدعوة، شاشة المراقبة،
                    وسجل الحضور.
                  </p>
                </div>

                <div className="py-3.5 space-y-1">
                  <p className="font-semibold text-white">دقة الطاقة الاستيعابية</p>
                  <p className="text-xs text-[#9CA3AF] leading-relaxed">
                    لا يُحتسب أي دخول قبل التأكيد (شخص واحد لكل عملية)، مع تحذير مرئي عند 90%
                    وإنذار أحمر وإيقاف فوري عند 100%.
                  </p>
                </div>
              </div>
            </div>

            <p className="text-xs text-[#8B93A1] leading-relaxed">
              يبدأ النظام بسجل فارغ تماماً (0 حضور) وتُحفظ بيانات مناسبتك وعمليات المسح الخاصة بك
              مباشرة بدون أي بيانات وهمية.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
