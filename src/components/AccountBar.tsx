import { useState } from 'react';
import {
  AlertCircle,
  Building2,
  Loader2,
  LogIn,
  LogOut,
  RotateCcw,
  Shield,
  User,
} from 'lucide-react';
import type { LoadedSessionAccount, UserRole } from '../services/joblinkDb';

export type WorkspaceMode = 'seeker' | 'company' | 'admin';

interface AccountBarProps {
  authReady: boolean;
  session: LoadedSessionAccount | null;
  authError: string | null;
  workspaceMode: WorkspaceMode;
  onChangeWorkspace: (mode: WorkspaceMode) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenWelcome?: () => void;
  onRegisterRole: (params: {
    role: UserRole;
    displayName: string;
    companyField?: string;
    city?: string;
  }) => Promise<void>;
}

export function AccountBar({
  authReady,
  session,
  authError,
  workspaceMode,
  onChangeWorkspace,
  onSignIn,
  onSignOut,
  onOpenWelcome,
  onRegisterRole,
}: AccountBarProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>('seeker');
  const [displayName, setDisplayName] = useState('');
  const [companyField, setCompanyField] = useState('خدمة عملاء');
  const [city, setCity] = useState('القاهرة');
  const [registering, setRegistering] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);

  async function handleSignInClick() {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSubmitRole(event: React.FormEvent) {
    event.preventDefault();
    setRoleError(null);
    const cleanName = displayName.trim();
    if (cleanName.length < 2) {
      setRoleError(
        selectedRole === 'company'
          ? 'اكتب اسم الشركة (حرفين على الأقل).'
          : 'اكتب اسماً مستعاراً للعرض (حرفين على الأقل).'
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

  const needsRoleSetup = Boolean(session && !session.account);

  return (
    <div className="print:hidden border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl space-y-3 px-4 py-3 sm:px-6">
        {/* Single Clear Starter Tier Demo Banner */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs leading-relaxed text-amber-950">
          <strong className="font-semibold">نسخة عرض تجريبية (وضع Starter):</strong>{' '}
          لا تُدخل بيانات شخصية حقيقية (جميع البيانات والوظائف تجريبية). التقييمات والمهارات تُعرض كـ{' '}
          <strong className="font-semibold">«تقييم مبدئي»</strong> وليست موثّقة عبر خادم.
        </div>

        {/* Auth & Workspace Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!authReady ? (
            <div className="inline-flex items-center gap-2 text-xs text-slate-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              جاري التحقق من الحساب...
            </div>
          ) : !session ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleSignInClick()}
                  disabled={signingIn}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-navy-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60 sm:text-sm"
                >
                  {signingIn ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" />
                  )}
                  تسجيل الدخول بجوجل (للوظائف الحقيقية والشركات والإدارة)
                </button>
                <span className="text-xs text-slate-500">
                  أو جرّب محلياً بدون تسجيل.
                </span>
                {onOpenWelcome && (
                  <button
                    type="button"
                    onClick={onOpenWelcome}
                    className="text-xs font-semibold text-navy-800 underline underline-offset-4 hover:text-accent-ink"
                  >
                    شاشة البداية
                  </button>
                )}
              </div>

              <div
                className="inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1"
                role="tablist"
                aria-label="تبديل مساحة العمل"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={workspaceMode === 'seeker'}
                  onClick={() => onChangeWorkspace('seeker')}
                  className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    workspaceMode === 'seeker'
                      ? 'bg-white text-navy-900 shadow-sm'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  الباحث عن عمل
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={workspaceMode === 'company'}
                  onClick={() => onChangeWorkspace('company')}
                  className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    workspaceMode === 'company'
                      ? 'bg-white text-navy-900 shadow-sm'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  لوحة الشركة (تجريبية)
                </button>
              </div>
            </div>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 sm:text-sm">
                  {session.account?.role === 'company' ? (
                    <Building2 className="h-4 w-4 text-accent" />
                  ) : (
                    <User className="h-4 w-4 text-navy-700" />
                  )}
                  <span>
                    {session.account?.displayName || session.user.email || 'حساب مسجّل'}
                  </span>
                </span>
                {session.account && (
                  <span className="text-xs text-slate-500">
                    · {session.account.role === 'company' ? 'حساب شركة' : 'باحث عن عمل'}
                    {session.isAdmin ? ' · مشرف' : ''}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {session.account && (
                  <div
                    className="inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1"
                    role="tablist"
                    aria-label="تبديل مساحة العمل"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={workspaceMode === 'seeker'}
                      onClick={() => onChangeWorkspace('seeker')}
                      className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                        workspaceMode === 'seeker'
                          ? 'bg-white text-navy-900 shadow-sm'
                          : 'text-slate-600 hover:text-navy-900'
                      }`}
                    >
                      الباحث عن عمل
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={workspaceMode === 'company'}
                      onClick={() => onChangeWorkspace('company')}
                      className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                        workspaceMode === 'company'
                          ? 'bg-white text-navy-900 shadow-sm'
                          : 'text-slate-600 hover:text-navy-900'
                      }`}
                    >
                      {session.account.role === 'company'
                        ? 'لوحة الشركة'
                        : 'لوحة الشركة (تجريبية)'}
                    </button>
                    {session.isAdmin && (
                      <button
                        type="button"
                        role="tab"
                        aria-selected={workspaceMode === 'admin'}
                        onClick={() => onChangeWorkspace('admin')}
                        className={`inline-flex min-h-[34px] items-center gap-1 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                          workspaceMode === 'admin'
                            ? 'bg-white text-navy-900 shadow-sm'
                            : 'text-slate-600 hover:text-navy-900'
                        }`}
                      >
                        <Shield className="h-3.5 w-3.5 text-accent" />
                        الإدارة
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  خروج
                </button>
              </div>
            </div>
          )}
        </div>

        {authError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
              {authError}
            </span>
            <button
              type="button"
              onClick={() => void handleSignInClick()}
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-4"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              إعادة المحاولة
            </button>
          </div>
        )}

        {/* One-time Role Choice (seeker or company ONLY — never admin) */}
        {needsRoleSetup && (
          <form
            onSubmit={(e) => void handleSubmitRole(e)}
            className="space-y-3 rounded-xl border border-navy-100 bg-navy-50/70 p-4"
          >
            <div className="space-y-1">
              <p className="text-sm font-bold text-navy-900">
                اختر نوع حسابك (يُحفظ مرة واحدة ولا يمكن تغييره لاحقاً)
              </p>
              <p className="text-xs text-slate-600">
                لا يمكن اختيار دور الإدارة من التطبيق؛ صلاحية الإدارة تُمنح فقط من لوحة قاعدة البيانات (`admins/&#123;uid&#125;`).
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedRole('seeker')}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
                  selectedRole === 'seeker'
                    ? 'bg-navy-900 text-white'
                    : 'border border-slate-300 bg-white text-slate-700'
                }`}
              >
                <User className="h-4 w-4" />
                باحث عن عمل
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('company')}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
                  selectedRole === 'company'
                    ? 'bg-navy-900 text-white'
                    : 'border border-slate-300 bg-white text-slate-700'
                }`}
              >
                <Building2 className="h-4 w-4" />
                شركة (تحتاج اعتماد الإدارة)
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
                className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-navy-900"
              />
              {selectedRole === 'company' && (
                <>
                  <input
                    type="text"
                    value={companyField}
                    onChange={(e) => setCompanyField(e.target.value)}
                    placeholder="مجال الشركة"
                    aria-label="مجال الشركة"
                    className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-navy-900"
                  />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="المدينة"
                    aria-label="المدينة"
                    className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-navy-900"
                  />
                </>
              )}
            </div>

            {roleError && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {roleError}
              </p>
            )}

            <button
              type="submit"
              disabled={registering}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {registering && <Loader2 className="h-4 w-4 animate-spin" />}
              حفظ نوع الحساب والمتابعة
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
