import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { LoadedSessionAccount, UserRole } from '../services/joblinkDb';

interface WelcomeSignInScreenProps {
  authReady: boolean;
  session: LoadedSessionAccount | null;
  authError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRegisterRole: (params: {
    role: UserRole;
    displayName: string;
    companyField?: string;
    city?: string;
  }) => Promise<void>;
  onEnterDemo: (preferredRole: UserRole) => void;
}

export function WelcomeSignInScreen({
  authReady,
  session,
  authError,
  onSignIn,
  onSignOut,
  onRegisterRole,
  onEnterDemo,
}: WelcomeSignInScreenProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>('seeker');
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [companyField, setCompanyField] = useState('خدمة عملاء');
  const [city, setCity] = useState('القاهرة');
  const [registering, setRegistering] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);

  const isFirstTimeSignedIn = Boolean(session && !session.account);

  async function handleGoogleSignIn() {
    setRoleError(null);
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  }

  async function handleGoogleSignOut() {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  }

  async function handleConfirmRole(event: React.FormEvent) {
    event.preventDefault();
    setRoleError(null);

    const cleanName = displayName.trim();
    if (cleanName.length < 2) {
      setRoleError(
        selectedRole === 'company'
          ? 'اكتب اسم الشركة (حرفين على الأقل).'
          : 'اكتب اسم عرض واضحاً (حرفين على الأقل).'
      );
      return;
    }

    setRegistering(true);
    try {
      await onRegisterRole({
        role: selectedRole,
        displayName: cleanName,
        companyField,
        city,
      });
      setDisplayName('');
    } catch (err) {
      setRoleError(
        err instanceof Error ? err.message : 'تعذّر حفظ الدور. أعد المحاولة.'
      );
    } finally {
      setRegistering(false);
    }
  }

  return (
    <div dir="rtl" className="flex min-h-screen flex-col justify-center bg-canvas px-4 py-10 text-[#0F172A]">
      <div className="mx-auto w-full max-w-2xl space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        {/* Starter Banner */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
          <strong className="font-semibold">نسخة عرض تجريبية (وضع Starter):</strong>{' '}
          لا تُدخل بيانات شخصية حقيقية. التقييمات والمهارات تُعرض كـ{' '}
          <strong className="font-semibold">«تقييم مبدئي»</strong>.
        </div>

        {/* Logo & Tagline */}
        <header className="space-y-3 text-center">
          <div className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            <span dir="ltr" className="inline-block">
              Job<span className="text-accent">Link</span>
            </span>
          </div>
          <p className="font-display text-lg font-bold text-navy-900 sm:text-xl">
            مش مهم كتبت إيه، المهم تعرف تعمل إيه.
          </p>
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-slate-600">
            منصة توظيف مبنية على المهارات لوظائف خدمة العملاء في مصر — بدون تحيّز، مع حساب الراتب الحقيقي بعد المواصلات.
          </p>
        </header>

        {/* Loading Auth State */}
        {!authReady ? (
          <div className="flex flex-col items-center justify-center gap-3 py-8 text-sm text-slate-600">
            <Loader2 className="h-6 w-6 animate-spin text-navy-800" />
            <span>جاري التحقق من حالة تسجيل الدخول...</span>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Two Clear Role Choices */}
            <fieldset className="space-y-2.5">
              <legend className="block text-sm font-semibold text-navy-900">
                {isFirstTimeSignedIn
                  ? 'أكّد نوع حسابك للمتابعة (يُحفظ مرة واحدة ولا يمكن تغييره لاحقاً):'
                  : 'اختر مسارك للمتابعة:'}
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('seeker');
                    setRoleError(null);
                  }}
                  className={`flex min-h-[76px] items-start gap-3 rounded-2xl border p-4 text-right transition-colors ${
                    selectedRole === 'seeker'
                      ? 'border-navy-900 bg-navy-50/70 text-navy-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <User
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      selectedRole === 'seeker' ? 'text-accent' : 'text-slate-500'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-bold">باحث عن عمل</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      أثبت مهاراتك واحسب الراتب الحقيقي بهوية مخفية.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('company');
                    setRoleError(null);
                  }}
                  className={`flex min-h-[76px] items-start gap-3 rounded-2xl border p-4 text-right transition-colors ${
                    selectedRole === 'company'
                      ? 'border-navy-900 bg-navy-50/70 text-navy-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <Building2
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      selectedRole === 'company' ? 'text-accent' : 'text-slate-500'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-bold">شركة</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      انشر وظائفك وراجع أفضل 5 مرشحين حسب المهارة.
                    </p>
                  </div>
                </button>
              </div>
            </fieldset>

            {/* Auth Error */}
            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                <span>{authError}</span>
              </div>
            )}

            {/* First-time signed-in user: confirm immutable role */}
            {isFirstTimeSignedIn && session ? (
              <form
                onSubmit={(e) => void handleConfirmRole(e)}
                className="space-y-4 rounded-2xl border border-navy-100 bg-navy-50/60 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-navy-900">
                    تم تسجيل الدخول بحساب:{' '}
                    <span className="font-bold">{session.user.email}</span>
                  </p>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleGoogleSignOut()}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {signingOut ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <LogOut className="h-3.5 w-3.5" />
                    )}
                    تسجيل الخروج
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={
                      selectedRole === 'company'
                        ? 'اسم الشركة (تجريبي)'
                        : 'اسم عرض مستعار (تجريبي)'
                    }
                    aria-label="اسم العرض"
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-navy-900 sm:col-span-3"
                  />
                  {selectedRole === 'company' && (
                    <>
                      <input
                        type="text"
                        value={companyField}
                        onChange={(e) => setCompanyField(e.target.value)}
                        placeholder="مجال الشركة"
                        aria-label="مجال الشركة"
                        className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-navy-900 sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="المدينة"
                        aria-label="المدينة"
                        className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-navy-900"
                      />
                    </>
                  )}
                </div>

                {roleError && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {roleError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={registering}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
                  >
                    {registering ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowLeft className="h-4 w-4" />
                    )}
                    تأكيد الدور والدخول للمنصة
                  </button>

                  <button
                    type="button"
                    onClick={() => onEnterDemo(selectedRole)}
                    className="text-xs font-semibold text-navy-800 underline underline-offset-4 hover:text-accent-ink"
                  >
                    جرّب النسخة التجريبية
                  </button>
                </div>
              </form>
            ) : (
              /* Not signed in yet: Google sign-in + Try Demo button */
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleGoogleSignIn()}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
                >
                  {signingIn ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" />
                  )}
                  تسجيل الدخول بحساب Google فقط
                </button>

                <button
                  type="button"
                  onClick={() => onEnterDemo(selectedRole)}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-navy-900 transition-colors hover:bg-slate-50"
                >
                  جرّب النسخة التجريبية
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <ShieldCheck className="h-4 w-4 shrink-0 text-navy-700" />
              <span>
                الدور يُحفظ مرة واحدة ولا يتغير لاحقاً · البيانات الشخصية مخفية حتى موافقتك.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
