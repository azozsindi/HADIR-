import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, Shield, User } from 'lucide-react';
import { useHadir } from '../context/HadirContext';
import { DEMO_ACCOUNTS } from '../services/demoSeed';
import { BrandMark } from '../components/BrandMark';

export function LoginPage() {
  const { login } = useHadir();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  const handleDemoFill = (demoUser: string, demoPass: string) => {
    setUsername(demoUser);
    setPassword(demoPass);
    setError(null);
  };

  const handleDemoDirectSignIn = async (demoUser: string, demoPass: string) => {
    setUsername(demoUser);
    setPassword(demoPass);
    setError(null);
    setSubmitting(true);
    const result = await login(demoUser, demoPass);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? 'تعذر تسجيل الدخول.');
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#0A0B0D] text-[#F1F3F5] flex flex-col">
      {/* Clean Top Bar */}
      <header className="pt-safe h-14 sm:h-16 px-4 sm:px-6 lg:px-10 border-b border-[#1E222B] flex items-center justify-between gap-4">
        <BrandMark />
        <span className="hidden sm:inline text-xs text-[#8B93A1] whitespace-nowrap">
          نظام إدارة دخول القاعات والمناسبات · المرحلة الأولى (واجهة تجريبية)
        </span>
        <span className="sm:hidden text-xs text-[#8B93A1] whitespace-nowrap">نسخة تجريبية</span>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 flex items-start sm:items-center justify-center p-4 sm:p-8 lg:p-12 pb-safe">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-stretch">
          {/* Login Form Panel */}
          <section className="lg:col-span-5 bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg p-5 sm:p-8 flex flex-col justify-between">
            <div className="space-y-5 sm:space-y-6">
              <div className="space-y-2">
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  تسجيل الدخول
                </h1>
                <p className="text-sm text-[#9CA3AF] leading-relaxed">
                  حساب واحد موحد يمنحك صلاحية كاملة للوصول إلى لوحة التحكم، ماسح QR الموحد، شاشة المراقبة، رمز الدعوة، وسجل الحضور.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-md bg-red-950/50 border border-red-800/70 text-sm text-red-200 leading-relaxed"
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
                      placeholder="manager"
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
                      autoComplete="current-password"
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
                  {submitting ? 'جاري التحقق...' : 'تسجيل الدخول'}
                </button>
              </form>
            </div>

            <div className="pt-5 mt-5 border-t border-[#1E222B] text-xs text-[#8B93A1] leading-relaxed">
              لا يتم حفظ أي مفاتيح سرية في الواجهة الأمامية. سيتم ربط المصادقة الحقيقية عبر Firebase Authentication في المرحلة القادمة.
            </div>
          </section>

          {/* System Brief & Single Trial Account Panel */}
          <section className="lg:col-span-7 bg-[#101216] border border-[#22262F] rounded-xl sm:rounded-lg p-5 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4 sm:space-y-5">
              <div className="flex items-center gap-2.5 text-sm font-medium text-[#D1D5DB]">
                <Shield className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
                <span>الحساب الموحد التجريبي (المرحلة الأولى — صلاحية شاملة)</span>
              </div>

              <p className="text-sm text-[#9CA3AF] leading-relaxed">
                يعتمد النظام حساباً واحداً فقط يتحكم في كل شيء ويعرض جميع الشاشات من قائمة موحدة:
              </p>

              {/* Single Demo Account Row */}
              <div className="divide-y divide-[#1E222B] border-y border-[#1E222B]">
                {DEMO_ACCOUNTS.map((item) => (
                  <div
                    key={item.account.id}
                    className="py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-base">
                        <span className="font-semibold text-white">{item.account.roleLabel}</span>
                        <span className="text-[#4B5262]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#9CA3AF]">{item.account.fullName}</span>
                      </div>
                      <p className="text-xs text-[#8B93A1] leading-relaxed">{item.description}</p>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-[#9CA3AF] pt-1">
                        <span>
                          المستخدم: <strong className="text-[#E5E7EB]">{item.account.username}</strong>
                        </span>
                        <span className="text-[#4B5262]" aria-hidden="true">
                          /
                        </span>
                        <span>
                          المرور: <strong className="text-[#E5E7EB]">{item.demoPasscode}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDemoFill(item.account.username, item.demoPasscode)}
                        className="min-h-[44px] px-3.5 rounded-lg border border-[#2C313C] text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#1B1F27] active:scale-[0.98] transition-all whitespace-nowrap"
                      >
                        تعبئة الحقول
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDemoDirectSignIn(item.account.username, item.demoPasscode)
                        }
                        className="min-h-[44px] px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-xs font-semibold text-white transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>دخول مباشر</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* What this single account accesses */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 text-xs text-[#D1D5DB]">
                <span>01. لوحة تحكم المناسبة</span>
                <span>02. ماسح رمز QR الموحد</span>
                <span>03. عداد مرات المسح المباشر</span>
                <span>04. شاشة المراقبة والإنذار</span>
                <span>05. طباعة وتنزيل رمز QR</span>
                <span>06. سجل الحضور والبحث</span>
              </div>
            </div>

            {/* Operational Rules Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-[#1E222B] text-xs">
              <div className="space-y-1">
                <p className="font-semibold text-[#E5E7EB]">QR واحد فقط للمناسبة</p>
                <p className="text-[#8B93A1] leading-relaxed">
                  رمز دعوة موحد واحد فقط، وفي كل مرة تمسحه يظهر لك عدد مرات المسح فوراً.
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-[#E5E7EB]">تأكيد دخول شخص واحد</p>
                <p className="text-[#8B93A1] leading-relaxed">
                  لا تُحتسب أي عملية قبل التأكيد اليدوي، وكل عملية مؤكدة تسجل شخصاً واحداً فقط.
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-[#E5E7EB]">حماية الطاقة الاستيعابية</p>
                <p className="text-[#8B93A1] leading-relaxed">
                  تحذير بصري عند 90% وإنذار أحمر مع إيقاف فوري للدخول عند 100%.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
