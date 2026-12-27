import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  FileUp,
  Loader2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { CANONICAL_SKILL_LABELS } from '../data/skillsCatalog';
import { DEMO_CV_SKILLS } from '../data/demoJobs';
import {
  normalizeSkillKey,
  resolveCanonicalSkillLabel,
  updateSkillLabel,
} from '../utils/matching';
import { formatSkillsCount } from '../utils/arabic';
import type { CandidateSkill, SeekerTab } from '../types';

interface CvUploadStepProps {
  cvFileName: string | null;
  pendingSkills: CandidateSkill[];
  confirmedSkills: CandidateSkill[];
  skillsConfirmed: boolean;
  verifiedCount: number;
  isDemoPersonaActive: boolean;
  onActivateDemoPersona: () => void;
  onSetPendingSkills: (fileName: string | null, skills: CandidateSkill[]) => void;
  onConfirmSkills: (skills: CandidateSkill[]) => void;
  onNavigate: (tab: SeekerTab) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/joblink_hero_calm_1798277736224.jpg';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result);
    };
    reader.onerror = () => reject(new Error('تعذّر قراءة ملف PDF من جهازك.'));
    reader.readAsDataURL(file);
  });
}

export function CvUploadStep({
  cvFileName,
  pendingSkills,
  confirmedSkills,
  skillsConfirmed,
  verifiedCount,
  isDemoPersonaActive,
  onActivateDemoPersona,
  onSetPendingSkills,
  onConfirmSkills,
  onNavigate,
}: CvUploadStepProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const consentCheckboxRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [cvUploadConsent, setCvUploadConsent] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [summaryNote, setSummaryNote] = useState<string | null>(null);
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [showAddError, setShowAddError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const CONSENT_REQUIRED_MESSAGE =
    'يُرجى الموافقة أولاً على إرسال ملف السيرة الذاتية إلى خدمة ذكاء اصطناعي لتحليلها.';

  // The editable draft shows pending extracted skills if present, otherwise confirmed skills.
  const workingSkills = pendingSkills.length > 0 ? pendingSkills : confirmedSkills;
  const hasUnsavedChanges = pendingSkills.length > 0;

  function openPdfPicker() {
    if (!cvUploadConsent) {
      setSummaryNote(null);
      setErrorMessage(CONSENT_REQUIRED_MESSAGE);
      consentCheckboxRef.current?.scrollIntoView({ block: 'center' });
      consentCheckboxRef.current?.focus();
      return;
    }
    fileInputRef.current?.click();
  }

  async function processPdfFile(file: File) {
    if (!cvUploadConsent) {
      setSummaryNote(null);
      setErrorMessage(CONSENT_REQUIRED_MESSAGE);
      consentCheckboxRef.current?.focus();
      return;
    }

    setErrorMessage(null);
    setSummaryNote(null);

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setErrorMessage('يُرجى اختيار ملف بصيغة PDF فقط.');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setErrorMessage('حجم الملف أكبر من 8 ميجابايت. يُرجى رفع نسخة أخف.');
      return;
    }

    setIsExtracting(true);
    try {
      const pdfBase64 = await readFileAsBase64(file);
      const response = await fetch('/api/cv/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: 'application/pdf',
          pdfBase64,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data?.error || 'تعذّر تحليل السيرة الذاتية حالياً.');
        return;
      }

      const extracted = Array.isArray(data?.skills) ? (data.skills as CandidateSkill[]) : [];
      onSetPendingSkills(file.name, extracted);
      setSummaryNote(
        data?.summaryNote ||
          (extracted.length > 0
            ? `تم استخراج ${extracted.length} مهارة من الملف. راجعها وعدّلها ثم أكّدها.`
            : 'لم نجد مهارات مكتوبة بوضوح داخل الملف. يمكنك إضافتها يدوياً بالأسفل.')
      );
    } catch {
      setErrorMessage('حدث انقطاع أثناء رفع الملف. تحقق من الاتصال وأعد المحاولة.');
    } finally {
      setIsExtracting(false);
    }
  }

  function handleLoadDemoCv() {
    setErrorMessage(null);
    onSetPendingSkills('سيرة_ذاتية_تجريبية_خدمة_عملاء.pdf', DEMO_CV_SKILLS);
    setSummaryNote(
      'تم تحميل 5 مهارات من سيرة ذاتية تجريبية (بيانات تجريبية) لتجربة الخطوات فوراً. يمكنك التعديل أو الحذف أو الإضافة قبل التأكيد.'
    );
  }

  function handleRemoveSkill(skillId: string) {
    const next = workingSkills.filter((skill) => skill.id !== skillId);
    onSetPendingSkills(cvFileName, next);
  }

  function handleSkillLabelChange(skillId: string, nextLabel: string) {
    const next = updateSkillLabel(workingSkills, skillId, nextLabel);
    if (next === workingSkills) return;
    onSetPendingSkills(cvFileName, next);
  }

  function handleAddSkill(rawLabel?: string) {
    setShowAddError(null);
    const input = (rawLabel ?? customSkillInput).trim();
    if (!input) {
      setShowAddError('اكتب اسم المهارة أولاً.');
      return;
    }

    const canonical = resolveCanonicalSkillLabel(input);
    const normalized = normalizeSkillKey(canonical);
    const exists = workingSkills.some(
      (s) => normalizeSkillKey(resolveCanonicalSkillLabel(s.label)) === normalized
    );
    if (exists) {
      setShowAddError('هذه المهارة موجودة بالفعل في قائمتك.');
      return;
    }

    const nextSkill: CandidateSkill = {
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: canonical,
      source: 'manual',
      verified: false,
      evidence: 'مضافة يدوياً بواسطة الباحث عن عمل',
    };

    onSetPendingSkills(cvFileName, [...workingSkills, nextSkill]);
    if (!rawLabel) setCustomSkillInput('');
  }

  function handleConfirm() {
    const cleaned = workingSkills
      .map((s) =>
        s.verified
          ? { ...s }
          : {
              ...s,
              label: resolveCanonicalSkillLabel(s.label),
            }
      )
      .filter((s) => s.label.trim().length > 0);

    if (cleaned.length === 0) {
      setShowAddError('أضف مهارة واحدة على الأقل قبل التأكيد.');
      return;
    }

    setShowAddError(null);
    onConfirmSkills(cleaned);
    setSummaryNote('تم حفظ وتأكيد مهاراتك في جواز المهارات بنجاح.');
  }

  const unusedSuggestions = CANONICAL_SKILL_LABELS.filter(
    (label) =>
      !workingSkills.some(
        (s) =>
          normalizeSkillKey(resolveCanonicalSkillLabel(s.label)) ===
          normalizeSkillKey(label)
      )
  ).slice(0, 6);

  return (
    <div className="space-y-10">
      {/* Calm Hero Split */}
      <section className="grid items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-center space-y-5 lg:col-span-7">
          <p className="text-sm font-medium text-accent-ink">
            خدمة العملاء في مصر · المرحلة الأولى (الباحث عن عمل) · بيانات الوظائف تجريبية
          </p>
          <h1 className="font-display text-3xl font-bold leading-snug tracking-tight text-navy-900 sm:text-4xl lg:text-[2.6rem]">
            مش مهم كتبت إيه،
            <br />
            المهم تعرف تعمل إيه.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            ارفع سيرتك الذاتية لاستخراج مهاراتك بدون اختراع أي معلومة غير موجودة،
            ثم أثبت قدراتك في موقف خدمة عملاء حقيقي لتظهر لك الوظائف المناسبة براتبها
            الصافي بعد المواصلات.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={openPdfPicker}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              ارفع سيرتك الذاتية (PDF)
            </button>
            <button
              type="button"
              onClick={handleLoadDemoCv}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-navy-900 transition-colors hover:border-navy-700 hover:bg-navy-50 whitespace-nowrap"
            >
              جرّب بسيرة ذاتية تجريبية
            </button>
            {!isDemoPersonaActive && (
              <button
                type="button"
                onClick={onActivateDemoPersona}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-accent bg-accent-soft px-5 py-3 text-sm font-semibold text-accent-ink transition-colors hover:bg-amber-100 whitespace-nowrap"
              >
                تشغيل شخصية عرض جاهزة (بضغطة واحدة)
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1 text-sm text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-navy-700" />
            <span>
              الاسم والصورة والنوع والعنوان مخفية عن الشركات تلقائياً حتى توافق أنت.
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-slate-200 bg-navy-900 sm:h-64 lg:h-full lg:min-h-[280px]">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="تصميم هادئ يعبّر عن ربط المهارات بفرص العمل في مصر"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 p-6 text-center text-white">
                <ShieldCheck className="mb-3 h-10 w-10 text-accent" />
                <p className="font-display text-lg font-semibold">توظيف عادل بالمهارة فقط</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3-Step Horizontal Progress Strip */}
      <section aria-label="خطواتك في المنصة" className="grid gap-5 border-y border-slate-200 py-5 sm:grid-cols-3">
        <div className="flex w-full items-start justify-start gap-3 text-right">
          <span
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
              skillsConfirmed && confirmedSkills.length > 0
                ? 'bg-emerald-700 text-white'
                : 'bg-navy-900 text-white'
            }`}
          >
            {skillsConfirmed && confirmedSkills.length > 0 ? <Check className="h-4 w-4" /> : '1'}
          </span>
          <div>
            <p className="text-sm font-semibold text-navy-900">ارفع سيرتك الذاتية</p>
            <p className="text-xs text-slate-600 tabular-nums">
              {skillsConfirmed && confirmedSkills.length > 0
                ? `تم تأكيد ${formatSkillsCount(confirmedSkills.length)}`
                : 'استخراج ومراجعة يدوية'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('task')}
          className="flex w-full items-start justify-start gap-3 text-right transition-opacity hover:opacity-80"
        >
          <span
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
              verifiedCount > 0 ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-navy-900'
            }`}
          >
            {verifiedCount > 0 ? <Check className="h-4 w-4" /> : '2'}
          </span>
          <div>
            <p className="text-sm font-semibold text-navy-900">حل مهمة عملية</p>
            <p className="text-xs text-slate-600 tabular-nums">
              {verifiedCount > 0
                ? `تم توثيق ${formatSkillsCount(verifiedCount)} عملياً`
                : 'تقييم من 0 إلى 100 بمعايير ثابتة'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('jobs')}
          className="flex w-full items-start justify-start gap-3 text-right transition-opacity hover:opacity-80"
        >
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-navy-900 tabular-nums">
            3
          </span>
          <div>
            <p className="text-sm font-semibold text-navy-900">طابق الوظائف والراتب الحقيقي</p>
            <p className="text-xs text-slate-600">نسبة تطابق محسوبة برمجياً</p>
          </div>
        </button>
      </section>

      {/* Main Upload & Skill Confirmation Area */}
      <section className="grid gap-8 lg:grid-cols-12">
        {/* Upload Zone */}
        <div className="space-y-4 lg:col-span-5">
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">
              1. استخراج المهارات من السيرة الذاتية
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              يقرأ النظام ملف PDF لاستخراج المهارات المكتوبة فعلاً مع اقتباس الدليل، ولا يخترع أي مهارة.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            disabled={!cvUploadConsent}
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void processPdfFile(file);
              event.target.value = '';
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (!cvUploadConsent) {
                setSummaryNote(null);
                setErrorMessage(CONSENT_REQUIRED_MESSAGE);
                consentCheckboxRef.current?.focus();
                return;
              }
              const file = e.dataTransfer.files?.[0];
              if (file) void processPdfFile(file);
            }}
            className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
              isDragging
                ? 'border-accent bg-accent-soft/60'
                : 'border-slate-300 bg-white'
            }`}
          >
            {isExtracting ? (
              <div className="space-y-3 py-6" role="status" aria-live="polite">
                <Loader2 className="mx-auto h-9 w-9 animate-spin text-navy-800" />
                <p className="text-base font-semibold text-navy-900">
                  جاري قراءة ملف PDF واستخراج المهارات المثبتة...
                </p>
                <p className="text-xs text-slate-600">
                  لا نحتفظ بالملف أو بالبيانات الشخصية على الخادم بعد الاستخراج.
                </p>
              </div>
            ) : (
              <div className="space-y-4 py-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                  <FileUp className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-navy-900">
                    اسحب ملف PDF هنا أو اختره من جهازك
                  </p>
                  <p className="text-xs text-slate-500">
                    الحد الأقصى 8 ميجابايت · عربي أو إنجليزي
                  </p>
                </div>

                <label
                  htmlFor="cv-upload-consent"
                  className="flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-right text-xs leading-relaxed text-slate-700"
                >
                  <input
                    ref={consentCheckboxRef}
                    id="cv-upload-consent"
                    type="checkbox"
                    checked={cvUploadConsent}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setCvUploadConsent(checked);
                      if (checked && errorMessage === CONSENT_REQUIRED_MESSAGE) {
                        setErrorMessage(null);
                      }
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-navy-900"
                  />
                  <span>
                    أوافق على إرسال ملف السيرة الذاتية إلى خدمة ذكاء اصطناعي لتحليله واستخراج المهارات فقط.
                  </span>
                </label>

                <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    disabled={!cvUploadConsent}
                    onClick={openPdfPicker}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    اختيار ملف PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadDemoCv}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    سيرة تجريبية
                  </button>
                </div>
              </div>
            )}
          </div>

          {cvFileName && (
            <p className="text-xs text-slate-600">
              الملف الحالي: <span className="font-medium text-navy-900">{cvFileName}</span>
            </p>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
              <div className="space-y-2">
                <p>{errorMessage}</p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={openPdfPicker}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-900 underline underline-offset-4"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    إعادة المحاولة
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      onSetPendingSkills('مثال_محفوظ_سيرة_تجريبية.pdf', DEMO_CV_SKILLS);
                      setSummaryNote(
                        'مثال محفوظ وليس تقييماً حياً — بيانات تجريبية للمراجعة فقط قبل أي تأكيد.'
                      );
                    }}
                    className="text-xs font-semibold text-navy-900 underline underline-offset-4"
                  >
                    عرض مثال محفوظ (وليس تقييماً حياً)
                  </button>
                </div>
              </div>
            </div>
          )}

          {summaryNote && !errorMessage && (
            <div
              role="status"
              className="rounded-xl border border-navy-100 bg-navy-50/70 p-4 text-sm text-navy-900"
            >
              {summaryNote}
            </div>
          )}
        </div>

        {/* Review, Edit & Confirm Skills */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-navy-900">
                راجع مهاراتك وأكّدها
              </h2>
              <p className="text-xs text-slate-600 tabular-nums">
                {formatSkillsCount(workingSkills.length)} في القائمة
                <span aria-hidden="true"> · </span>
                {hasUnsavedChanges
                  ? 'مسودة بانتظار تأكيدك'
                  : skillsConfirmed && confirmedSkills.length > 0
                    ? 'مؤكّدة ومحفوظة في جوازك'
                    : 'لم تتم إضافة مهارات بعد'}
              </p>
            </div>
          </div>

          {workingSkills.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-base font-medium text-navy-900">
                قائمة مهاراتك فارغة حالياً
              </p>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
                ارفع ملف PDF، أو اضغط «سيرة تجريبية»، أو أضف مهاراتك الفعلية يدوياً من الأسفل.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {workingSkills.map((skill) => (
                <li key={skill.id} className="space-y-2 py-3.5 first:pt-0">
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={skill.label}
                      readOnly={skill.verified}
                      disabled={skill.verified}
                      aria-readonly={skill.verified}
                      onChange={(e) => handleSkillLabelChange(skill.id, e.target.value)}
                      aria-label={
                        skill.verified
                          ? `اسم المهارة ${skill.label} (مقيّمة مبدئياً — غير قابل للتعديل)`
                          : `تعديل اسم المهارة ${skill.label}`
                      }
                      className={`min-h-[44px] flex-1 rounded-lg border px-3 text-sm font-medium text-navy-900 transition-colors ${
                        skill.verified
                          ? 'cursor-not-allowed border-emerald-200 bg-emerald-50/50 text-navy-900'
                          : 'border-slate-200 bg-slate-50/70 focus:border-navy-700 focus:bg-white'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill.id)}
                      aria-label={`حذف المهارة ${skill.label}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-medium text-navy-800">
                      {skill.verified
                        ? 'تقييم مبدئي'
                        : skill.source === 'cv'
                          ? 'مستخرجة من السيرة'
                          : 'مضافة يدوياً'}
                    </span>
                    {skill.verified && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-600">
                          لا يمكن تعديل الاسم — أضف مهارة جديدة بالأسفل
                        </span>
                      </>
                    )}
                    {skill.evidence && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-600">{skill.evidence}</span>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* Add Custom Skill */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <label
              htmlFor="manual-skill-input"
              className="block text-sm font-medium text-navy-900"
            >
              أضف مهارة تتقنها فعلاً يدوياً
            </label>
            <div className="flex gap-2">
              <input
                id="manual-skill-input"
                type="text"
                value={customSkillInput}
                onChange={(e) => {
                  setCustomSkillInput(e.target.value);
                  if (showAddError) setShowAddError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="مثال: أنظمة إدارة العملاء CRM أو اللغة الإنجليزية"
                className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 focus:border-navy-700"
              />
              <button
                type="button"
                onClick={() => handleAddSkill()}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-navy-900 bg-white px-4 text-sm font-medium text-navy-900 transition-colors hover:bg-navy-50 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                إضافة
              </button>
            </div>
            {showAddError && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {showAddError}
              </p>
            )}

            {unusedSuggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
                <span className="text-xs text-slate-500">مهارات خدمة عملاء شائعة:</span>
                {unusedSuggestions.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleAddSkill(label)}
                    className="min-h-[36px] text-xs font-medium text-navy-800 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-accent-ink hover:decoration-accent"
                  >
                    + {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary Confirm & Proceed Actions */}
          <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleConfirm}
              disabled={workingSkills.length === 0}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              <Check className="h-4 w-4" />
              {hasUnsavedChanges || !skillsConfirmed
                ? 'تأكيد وحفظ المهارات'
                : 'تم التأكيد — تحديث القائمة'}
            </button>

            {skillsConfirmed && confirmedSkills.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('task')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-navy-900 transition-colors hover:bg-navy-50"
              >
                انتقل للمهمة العملية
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
