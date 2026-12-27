import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { formatArabicDateTime } from '../utils/applications';
import { getAnonymousPassportProjection } from '../utils/matching';
import type {
  CandidateSkill,
  CompletedGigRecord,
  DemoJob,
  HiddenPersonalInfo,
  SeekerTab,
  TaskEvaluationResult,
} from '../types';

interface SkillsPassportStepProps {
  anonymousCode: string;
  hiddenPersonalInfo: HiddenPersonalInfo;
  skills: CandidateSkill[];
  skillsConfirmed: boolean;
  latestEvaluation: TaskEvaluationResult | null;
  completedGigs: CompletedGigRecord[];
  approvedJobs: DemoJob[];
  onRevokeApproval: (jobId: string) => void;
  onNavigate: (tab: SeekerTab) => void;
  onOpenFirstGigs: () => void;
}

export function SkillsPassportStep({
  anonymousCode,
  hiddenPersonalInfo,
  skills,
  skillsConfirmed,
  latestEvaluation,
  completedGigs,
  approvedJobs,
  onRevokeApproval,
  onNavigate,
  onOpenFirstGigs,
}: SkillsPassportStepProps) {
  const [previewRevealed, setPreviewRevealed] = useState(false);

  const verifiedSkills = skills.filter((skill) => skill.verified);
  const confirmedOnlySkills = skills.filter((skill) => !skill.verified);

  const projection = getAnonymousPassportProjection({
    anonymousCode,
    hiddenPersonalInfo,
    isApprovedByCandidate: previewRevealed,
  });

  const hasAnySkills = skills.length > 0;
  const isCompletelyEmpty = !hasAnySkills && completedGigs.length === 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-sm font-medium text-accent-ink">
            الخطوة 3 · هويتك المهنية بدون تحيّز
          </p>
          <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            جواز المهارات
          </h1>
          <p className="max-w-2xl text-base text-slate-600">
            هذا ما تراه الشركات عنك قبل موافقتك: مهاراتك المقيّمة مبدئياً ونتيجة المهمة العملية فقط.
            الاسم والصورة والنوع والعنوان تظل مخفية تماماً.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setPreviewRevealed(false);
            window.setTimeout(() => window.print(), 50);
          }}
          className="print:hidden inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-navy-900 bg-white px-4 text-xs font-semibold text-navy-900 transition-colors hover:bg-navy-50 whitespace-nowrap sm:text-sm"
        >
          <Printer className="h-4 w-4" />
          طباعة جواز المهارات
        </button>
      </header>

      {/* Deep Blue Skills Passport Card */}
      <section className="overflow-hidden rounded-2xl border border-navy-800 bg-navy-900 text-white">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs text-navy-100">
              <span>جواز مهارات رقمي · خدمة عملاء</span>
              <span aria-hidden="true">·</span>
              <span>محفوظ محلياً في المتصفح (نموذج تجريبي)</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-4">
              <h2 className="font-display text-3xl font-bold tracking-tight tabular-nums">
                مرشح #{projection.displayId}
              </h2>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-300">
                {projection.identityRevealed ? (
                  <>
                    <Eye className="h-4 w-4" />
                    معاينة بعد موافقتك
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    هويتك مخفية عن الشركات
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-white/15 pt-5 text-sm">
              <div>
                <p className="text-xs text-navy-100/80">تقييمات مبدئية</p>
                <p className="font-display mt-1 text-2xl font-bold tabular-nums">
                  {verifiedSkills.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-navy-100/80">المهارات المؤكّدة</p>
                <p className="font-display mt-1 text-2xl font-bold tabular-nums">
                  {skills.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-navy-100/80">درجة المهمة</p>
                <p className="font-display mt-1 text-2xl font-bold tabular-nums">
                  {latestEvaluation ? `${latestEvaluation.totalScore}` : '—'}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-white/15 bg-navy-800/70 p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-navy-100">
                البيانات الشخصية المحمية
              </p>
              <button
                type="button"
                onClick={() => setPreviewRevealed((prev) => !prev)}
                className="print:hidden inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/20 px-3 text-xs font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                {previewRevealed ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    إخفاء المعاينة
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    معاينة بعد الموافقة
                  </>
                )}
              </button>
            </div>

            <dl className="divide-y divide-white/10 text-sm">
              <div className="flex items-center justify-between py-2">
                <dt className="text-navy-100/80">الاسم</dt>
                <dd className={projection.identityRevealed ? 'font-semibold text-white print:hidden' : 'text-amber-200'}>
                  {projection.fullName}
                </dd>
                {projection.identityRevealed && (
                  <dd className="hidden text-amber-200 print:inline">مخفي في النسخة المطبوعة</dd>
                )}
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-navy-100/80">الصورة</dt>
                <dd className={projection.identityRevealed ? 'font-semibold text-white print:hidden' : 'text-amber-200'}>
                  {projection.photoStatus}
                </dd>
                {projection.identityRevealed && (
                  <dd className="hidden text-amber-200 print:inline">مخفية في النسخة المطبوعة</dd>
                )}
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-navy-100/80">النوع</dt>
                <dd className={projection.identityRevealed ? 'font-semibold text-white print:hidden' : 'text-amber-200'}>
                  {projection.gender}
                </dd>
                {projection.identityRevealed && (
                  <dd className="hidden text-amber-200 print:inline">مخفي في النسخة المطبوعة</dd>
                )}
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-navy-100/80">العنوان</dt>
                <dd className={projection.identityRevealed ? 'font-semibold text-white print:hidden' : 'text-amber-200'}>
                  {projection.address}
                </dd>
                {projection.identityRevealed && (
                  <dd className="hidden text-amber-200 print:inline">مخفي في النسخة المطبوعة</dd>
                )}
              </div>
            </dl>
          </div>
        </div>
      </section>

      {isCompletelyEmpty ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-navy-700" />
          <h2 className="font-display text-lg font-bold text-navy-900">
            جواز مهاراتك لم يمتلئ بعد
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            ارفع سيرتك الذاتية وأكّد مهاراتك أو أنجز المهمة العملية لتظهر تقييماتك المبدئية هنا.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => onNavigate('cv')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-navy-900 px-5 text-sm font-semibold text-white hover:bg-navy-800"
            >
              ابدأ برفع السيرة الذاتية
            </button>
            <button
              type="button"
              onClick={() => onNavigate('task')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-medium text-navy-900 hover:bg-slate-50"
            >
              انتقل للمهمة العملية
            </button>
          </div>
        </section>
      ) : hasAnySkills ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Verified Skills (from Practical Task) */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900">
                  تقييمات مبدئية
                </h2>
                <p className="text-xs text-slate-600">
                  نتيجة المهمة العملية (70% فأكثر) — تقييم مبدئي
                </p>
              </div>
              <span className="text-sm font-bold text-navy-900 tabular-nums">
                {verifiedSkills.length}
              </span>
            </div>

            {verifiedSkills.length === 0 ? (
              <div className="space-y-3 py-6 text-center">
                <p className="text-sm text-slate-600">
                  لم تنجز المهمة العملية بعد. أنجزها لإضافة تقييم مبدئي لمهاراتك.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('task')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-medium text-white hover:bg-navy-800"
                >
                  ابدأ المهمة العملية
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {verifiedSkills.map((skill) => (
                  <li key={skill.id} className="space-y-1 py-3.5 first:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy-900">
                        <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                        {skill.label}
                      </span>
                      {typeof skill.score === 'number' && (
                        <span className="text-xs font-semibold text-emerald-800 tabular-nums">
                          {skill.score} / 100
                        </span>
                      )}
                    </div>
                    {skill.evidence && (
                      <p className="pr-6 text-xs text-slate-600">
                        دليل التوثيق: «{skill.evidence}»
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Confirmed Skills (from CV or manual entry) */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900">
                  مهارات مؤكّدة من السيرة الذاتية
                </h2>
                <p className="text-xs text-slate-600">
                  {skillsConfirmed
                    ? 'راجعتها وأكّدتها بنفسك'
                    : 'تحتاج إلى تأكيد نهائي من صفحة السيرة'}
                </p>
              </div>
              <span className="text-sm font-bold text-navy-900 tabular-nums">
                {confirmedOnlySkills.length}
              </span>
            </div>

            {confirmedOnlySkills.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-600">
                كل مهاراتك الحالية لها تقييم مبدئي.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {confirmedOnlySkills.map((skill) => (
                  <li key={skill.id} className="space-y-1 py-3.5 first:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-medium text-navy-900">
                        <FileText className="h-4 w-4 shrink-0 text-navy-700" />
                        {skill.label}
                      </span>
                      <span className="text-xs text-slate-500">
                        {skill.source === 'manual' ? 'يدوية' : 'من السيرة'}
                      </span>
                    </div>
                    {skill.evidence && (
                      <p className="pr-6 text-xs text-slate-600">{skill.evidence}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={() => onNavigate('cv')}
              className="text-xs font-semibold text-navy-800 underline underline-offset-4 hover:text-accent-ink"
            >
              تعديل المهارات أو رفع سيرة محدثة
            </button>
          </section>
        </div>
      ) : null}

      {/* Completed First Gigs Section */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">
              المهام المدفوعة المنجزة (أول مهمة)
            </h2>
            <p className="text-xs text-slate-600">
              تُضاف تلقائياً هنا بمجرد أن تؤكد الشركة إتمام المهمة.
            </p>
          </div>
          <span className="text-sm font-bold text-navy-900 tabular-nums">
            {completedGigs.length}
          </span>
        </div>

        {completedGigs.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-3 py-2 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-600">
              لم تكمل أي مهمة مدفوعة قصيرة بعد. أنجز أول مهمة لبناء سجل عملي تجريبي.
            </p>
            <button
              type="button"
              onClick={onOpenFirstGigs}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border border-navy-900 bg-white px-4 text-xs font-semibold text-navy-900 hover:bg-navy-50 whitespace-nowrap"
            >
              تصفّح المهام القصيرة
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {completedGigs.map((gig) => (
              <li key={gig.id} className="space-y-1.5 py-3.5 first:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy-900">
                    <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                    {gig.title}
                  </span>
                  <span className="text-xs font-semibold text-navy-800 tabular-nums">
                    {gig.payEgp.toLocaleString('en-US')} ج.م · الدفع خارج التطبيق
                  </span>
                </div>
                <p className="pr-6 text-xs text-slate-600">
                  {gig.companyName}
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">
                    تم تأكيد الإنجاز: {formatArabicDateTime(gig.completedAt)}
                  </span>
                </p>
                {gig.relatedSkills.length > 0 && (
                  <p className="pr-6 text-xs text-slate-600">
                    المهارات المرتبطة: {gig.relatedSkills.join(' · ')}
                  </p>
                )}
                {gig.companyCompletionNote && (
                  <p className="pr-6 text-xs text-emerald-800">
                    ملاحظة الشركة: {gig.companyCompletionNote}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Approved Companies List */}
      <section className="print:hidden space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">
              الشركات التي وافقت على إظهار بياناتك لها
            </h2>
            <p className="text-xs text-slate-600">
              عند إلغاء الموافقة يتم حذف بياناتك الشخصية فوراً ولا تعود متاحة للشركة داخل JobLink، لكن ذلك لا يمسح أي بيانات شاهدتها الشركة أو حفظتها قبل وقت الإلغاء.
            </p>
          </div>
          <span className="text-sm font-bold text-navy-900 tabular-nums">
            {approvedJobs.length}
          </span>
        </div>

        {approvedJobs.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-3 py-3 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-600">
              لم توافق لأي شركة بعد. تصفّح الوظائف المناسبة وأبدِ اهتمامك فقط بالشركات التي ترتاح لها.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover whitespace-nowrap"
            >
              تصفّح الوظائف المناسبة
              <ArrowLeft className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {approvedJobs.map((job) => (
              <li
                key={job.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-sm font-semibold text-navy-900">{job.title}</p>
                    <p className="text-xs text-slate-600">
                      {job.companyName} · {job.district}، {job.city} · بيانات تجريبية
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRevokeApproval(job.id)}
                  className="min-h-[40px] self-start rounded-lg border border-slate-300 px-3.5 text-xs font-medium text-slate-700 hover:bg-red-50 hover:text-red-800 sm:self-center whitespace-nowrap"
                >
                  إلغاء الموافقة وإخفاء الهوية
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
