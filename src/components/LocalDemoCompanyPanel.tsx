import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ListChecks,
  Plus,
  UserCheck,
} from 'lucide-react';
import {
  APPLICATION_STATUS_LABELS,
  REJECTION_REASON_OPTIONS,
} from '../utils/applications';
import {
  rankTopShortlist,
  skillKeyToLabel,
  type RankableApplication,
} from '../utils/cloudRules';
import { GIG_STATUS_LABELS, type NewGigInput } from '../utils/firstGigs';
import {
  calculateJobMatch,
  getAnonymousPassportProjection,
} from '../utils/matching';
import type {
  ApplicationRecord,
  ApplicationStatus,
  CandidateSkill,
  DemoJob,
  FirstGig,
  GigStatus,
  HiddenPersonalInfo,
  RejectionReason,
  TaskEvaluationResult,
} from '../types';

export interface LocalDemoCompanyPanelProps {
  applications: ApplicationRecord[];
  jobs: DemoJob[];
  skills: CandidateSkill[];
  anonymousCode: string;
  hiddenPersonalInfo: HiddenPersonalInfo;
  approvedJobIds: string[];
  latestEvaluation: TaskEvaluationResult | null;
  gigs: FirstGig[];
  onCompanyOpenProfile: (applicationId: string) => void;
  onCompanyUpdateStatus: (
    applicationId: string,
    params: {
      status: ApplicationStatus;
      rejectionReason?: RejectionReason;
      rejectionNote?: string;
    }
  ) => { ok: boolean; error?: string };
  onSeedDemoApplication: () => void;
  onCreateGig: (input: NewGigInput) => { ok: boolean; error?: string };
  onConfirmCompletion: (gigId: string, completionNote: string) => void;
}

const FICTIONAL_SHORTLIST_CANDIDATES: RankableApplication[] = [
  {
    applicationId: 'fict-1',
    anonymousCode: 'EG-2104',
    matchPercent: 100,
    matchedSkillKeys: ['clear_comm', 'empathy', 'problem_solving', 'chat_social', 'crm_systems'],
    missingSkillKeys: [],
    preliminaryScore: 92,
    completedGigsCount: 2,
    status: 'shortlisted',
    identityApproved: false,
    createdAtMs: 100,
  },
  {
    applicationId: 'fict-2',
    anonymousCode: 'EG-3318',
    matchPercent: 80,
    matchedSkillKeys: ['clear_comm', 'empathy', 'problem_solving', 'chat_social'],
    missingSkillKeys: ['crm_systems'],
    preliminaryScore: 84,
    completedGigsCount: 1,
    status: 'viewed',
    identityApproved: false,
    createdAtMs: 120,
  },
  {
    applicationId: 'fict-3',
    anonymousCode: 'EG-1945',
    matchPercent: 80,
    matchedSkillKeys: ['clear_comm', 'empathy', 'problem_solving', 'crm_systems'],
    missingSkillKeys: ['chat_social'],
    preliminaryScore: 89,
    completedGigsCount: 0,
    status: 'sent',
    identityApproved: false,
    createdAtMs: 90,
  },
  {
    applicationId: 'fict-4',
    anonymousCode: 'EG-5501',
    matchPercent: 60,
    matchedSkillKeys: ['clear_comm', 'empathy', 'problem_solving'],
    missingSkillKeys: ['chat_social', 'crm_systems'],
    preliminaryScore: 79,
    completedGigsCount: 0,
    status: 'sent',
    identityApproved: false,
    createdAtMs: 150,
  },
  {
    applicationId: 'fict-5',
    anonymousCode: 'EG-6720',
    matchPercent: 60,
    matchedSkillKeys: ['clear_comm', 'chat_social', 'crm_systems'],
    missingSkillKeys: ['empathy', 'problem_solving'],
    preliminaryScore: 72,
    completedGigsCount: 0,
    status: 'sent',
    identityApproved: false,
    createdAtMs: 180,
  },
  {
    applicationId: 'fict-6',
    anonymousCode: 'EG-7890',
    matchPercent: 40,
    matchedSkillKeys: ['clear_comm', 'empathy'],
    missingSkillKeys: ['problem_solving', 'chat_social', 'crm_systems'],
    preliminaryScore: 68,
    completedGigsCount: 0,
    status: 'sent',
    identityApproved: false,
    createdAtMs: 200,
  },
];

function getStatusTextClass(status: ApplicationStatus): string {
  switch (status) {
    case 'sent':
      return 'text-slate-700';
    case 'viewed':
      return 'text-navy-800';
    case 'shortlisted':
      return 'text-accent-ink';
    case 'accepted':
      return 'text-emerald-800';
    case 'rejected':
      return 'text-red-800';
  }
}

function getGigStatusClass(status: GigStatus): string {
  switch (status) {
    case 'open':
      return 'text-navy-800';
    case 'applied':
      return 'text-accent-ink';
    case 'submitted':
      return 'text-navy-700';
    case 'completed':
      return 'text-emerald-800';
  }
}

export function LocalDemoCompanyPanel({
  applications,
  jobs,
  skills,
  anonymousCode,
  hiddenPersonalInfo,
  approvedJobIds,
  latestEvaluation,
  gigs,
  onCompanyOpenProfile,
  onCompanyUpdateStatus,
  onSeedDemoApplication,
  onCreateGig,
  onConfirmCompletion,
}: LocalDemoCompanyPanelProps) {
  // Application review state
  const [openProfileAppId, setOpenProfileAppId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<ApplicationStatus>('shortlisted');
  const [draftReason, setDraftReason] = useState<RejectionReason | ''>('');
  const [draftNote, setDraftNote] = useState('');
  const [companyError, setCompanyError] = useState<string | null>(null);
  const [companyFeedback, setCompanyFeedback] = useState<string | null>(null);

  // First Gig creation & completion state
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [scope, setScope] = useState('');
  const [deadline, setDeadline] = useState('');
  const [payEgp, setPayEgp] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [gigFormError, setGigFormError] = useState<string | null>(null);
  const [gigFormSuccess, setGigFormSuccess] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState<Record<string, string>>({});
  const [gigFeedback, setGigFeedback] = useState<string | null>(null);

  const previewShortlist = useMemo(
    () => rankTopShortlist(FICTIONAL_SHORTLIST_CANDIDATES, 5),
    []
  );

  const enrichedApps = useMemo(() => {
    return applications
      .map((app) => {
        const job = jobs.find((item) => item.id === app.jobId);
        if (!job) return null;
        const match = calculateJobMatch(skills, job);
        return { app, job, match };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort(
        (a, b) =>
          new Date(b.app.updatedAt).getTime() - new Date(a.app.updatedAt).getTime()
      );
  }, [applications, jobs, skills]);

  function handleOpenProfile(app: ApplicationRecord) {
    setOpenProfileAppId(app.id);
    setDraftStatus(
      app.status === 'sent' || app.status === 'viewed' ? 'shortlisted' : app.status
    );
    setDraftReason(app.rejectionReason || '');
    setDraftNote(app.rejectionNote || '');
    setCompanyError(null);
    setCompanyFeedback(
      app.status === 'sent'
        ? 'تم فتح ملف المرشح وتحديث الحالة تلقائياً إلى «تمت المشاهدة».'
        : null
    );
    onCompanyOpenProfile(app.id);
  }

  function handleSaveCompanyStatus(appId: string) {
    setCompanyError(null);
    setCompanyFeedback(null);

    if (draftStatus === 'rejected' && !draftReason) {
      setCompanyError(
        'يجب اختيار سبب الرفض (مهارة ناقصة، الموقع، الراتب، أو سبب آخر) قبل الحفظ.'
      );
      return;
    }

    const result = onCompanyUpdateStatus(appId, {
      status: draftStatus,
      rejectionReason:
        draftStatus === 'rejected' ? (draftReason as RejectionReason) : undefined,
      rejectionNote: draftNote,
    });

    if (!result.ok) {
      setCompanyError(result.error || 'تعذّر حفظ الحالة.');
      return;
    }

    setCompanyFeedback(
      `تم تحديث حالة الطلب إلى «${APPLICATION_STATUS_LABELS[draftStatus]}» وتظهر الآن في تتبّع طلبات الباحث.`
    );
  }

  function handlePostGig(event: React.FormEvent) {
    event.preventDefault();
    setGigFormError(null);
    setGigFormSuccess(null);

    const parsedSkills = skillsText
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const result = onCreateGig({
      title,
      companyName,
      scope,
      deadline,
      payEgp: Number(payEgp),
      relatedSkills: parsedSkills,
    });

    if (!result.ok) {
      setGigFormError(result.error || 'يرجى مراجعة بيانات المهمة.');
      return;
    }

    setTitle('');
    setCompanyName('');
    setScope('');
    setDeadline('');
    setPayEgp('');
    setSkillsText('');
    setGigFormSuccess('تم نشر المهمة المدفوعة محلياً وهي ظاهرة الآن في تبويب «أول مهمة مدفوعة».');
  }

  function handleCompanyConfirmGig(gigId: string) {
    const note = completionNotes[gigId] || '';
    onConfirmCompletion(gigId, note);
    setGigFeedback('تم تأكيد إنجاز المهمة وإضافتها إلى جواز مهارات الباحث (محلياً).');
  }

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-accent-soft p-4 text-sm text-accent-ink">
        <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
        <p>
          <strong className="font-semibold text-navy-900">
            لوحة الشركة التجريبية (محاكاة محلية — بيانات تجريبية فقط):
          </strong>{' '}
          كل الإجراءات هنا تعمل محلياً في المتصفح لاختبار تجربة الشركة دون الحاجة لتسجيل دخول، ولا تُكتب في قاعدة بيانات Firestore.
        </p>
      </div>

      {/* Preview: Top-5 Anonymous Shortlist (No Sign-in Required) */}
      <section className="space-y-4 rounded-2xl border border-navy-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-ink">
              <ListChecks className="h-4 w-4" />
              معاينة فرز الشركة (مرشحون افتراضيون — بدون تسجيل دخول)
            </p>
            <h2 className="font-display mt-1 text-xl font-bold text-navy-900">
              أفضل 5 مرشحين مجهولي الهوية (أخصائي خدمة عملاء)
            </h2>
            <p className="text-xs text-slate-600">
              ترتيب برمجي حتمي بنسب التطابق، ثم المهام المنجزة عند التساوي فقط، مع إخفاء الاسم والصورة والنوع والعنوان.
            </p>
          </div>
          <span className="text-xs font-semibold text-navy-800">
            بيانات افتراضية للعرض
          </span>
        </div>

        <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {previewShortlist.map((item) => (
            <li
              key={item.applicationId}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-navy-900 tabular-nums">
                    #{item.rank} · مرشح #{item.anonymousCode}
                  </span>
                  <span dir="ltr" className="text-sm font-bold text-emerald-800 tabular-nums">
                    {item.matchPercent}%
                  </span>
                </div>
                <p className="text-[11px] font-medium text-amber-900">
                  الهوية الشخصية مخفية حتى موافقة المرشح
                </p>
                <ul className="space-y-1 text-xs text-slate-700">
                  {item.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </div>
              <p className="border-t border-slate-200/70 pt-2 text-[11px] text-slate-500">
                المهارات المتطابقة: {item.matchedSkillKeys.map(skillKeyToLabel).join('، ')}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Section 1: Local Demo Application Review */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">
              مراجعة طلبات المتقدمين (تجريبي محلي)
            </h2>
            <p className="text-xs text-slate-600">
              فتح ملف أي مرشح يحوّل حالته تلقائياً إلى «تمت المشاهدة»، والرفض يتطلب اختيار سبب واضح.
            </p>
          </div>
          {enrichedApps.length === 0 && (
            <button
              type="button"
              onClick={onSeedDemoApplication}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-navy-900 bg-white px-4 text-xs font-semibold text-navy-900 hover:bg-navy-50"
            >
              إضافة طلب تجريبي للاختبار
            </button>
          )}
        </div>

        {enrichedApps.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            لا توجد طلبات محلية بعد. أبدِ اهتمامك بوظيفة من صفحة «الوظائف المناسبة» أو اضغط «إضافة طلب تجريبي للاختبار».
          </p>
        ) : (
          <div className="space-y-4">
            {enrichedApps.map(({ app, job, match }) => {
              const isOpen = openProfileAppId === app.id;
              const isApproved = approvedJobIds.includes(job.id);
              const projection = getAnonymousPassportProjection({
                anonymousCode,
                hiddenPersonalInfo,
                isApprovedByCandidate: isApproved,
              });

              return (
                <article
                  key={app.id}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500">
                        {job.companyName} · {job.title} · بيانات تجريبية
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-display text-lg font-bold text-navy-900 tabular-nums">
                          {projection.identityRevealed
                            ? projection.fullName
                            : `مرشح #${projection.displayId}`}
                        </h3>
                        <span className="text-xs font-medium text-slate-600 tabular-nums">
                          التطابق:{' '}
                          <span dir="ltr" className="inline-block font-semibold text-navy-900">
                            {match.matchPercent}%
                          </span>
                        </span>
                        <span className={`text-xs font-semibold ${getStatusTextClass(app.status)}`}>
                          {APPLICATION_STATUS_LABELS[app.status]}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenProfile(app)}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap"
                    >
                      <UserCheck className="h-4 w-4" />
                      {isOpen ? 'تحديث قرار الشركة' : 'فتح ملف المرشح'}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="grid gap-6 border-t border-slate-100 pt-5 lg:grid-cols-12">
                      <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm lg:col-span-5">
                        <p className="text-xs font-semibold text-navy-900">ملخص ملف المرشح</p>
                        <dl className="divide-y divide-slate-200/70 text-xs">
                          <div className="flex justify-between py-2">
                            <dt className="text-slate-500">الاسم</dt>
                            <dd className="font-medium text-navy-900">{projection.fullName}</dd>
                          </div>
                          <div className="flex justify-between py-2">
                            <dt className="text-slate-500">النوع / العنوان</dt>
                            <dd className="font-medium text-navy-900">
                              {projection.identityRevealed
                                ? `${projection.gender} · ${projection.address}`
                                : 'مخفية حتى موافقة المرشح'}
                            </dd>
                          </div>
                          <div className="flex justify-between py-2">
                            <dt className="text-slate-500">درجة المهمة (تقييم مبدئي)</dt>
                            <dd className="font-semibold text-navy-900 tabular-nums">
                              {latestEvaluation ? `${latestEvaluation.totalScore} / 100` : 'لم تُنجَز بعد'}
                            </dd>
                          </div>
                          <div className="py-2">
                            <dt className="mb-1 text-slate-500">
                              المهارات المتطابقة ({match.matchedSkills.length})
                            </dt>
                            <dd className="font-medium text-emerald-800">
                              {match.matchedSkills.length > 0
                                ? match.matchedSkills.join('، ')
                                : 'لا يوجد تطابق مسجّل'}
                            </dd>
                          </div>
                          <div className="py-2">
                            <dt className="mb-1 text-slate-500">
                              المهارات الناقصة ({match.missingSkills.length})
                            </dt>
                            <dd className="font-medium text-accent-ink">
                              {match.missingSkills.length > 0
                                ? match.missingSkills.join('، ')
                                : 'يستوفي جميع المهارات'}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="space-y-4 lg:col-span-7">
                        <fieldset className="space-y-2">
                          <legend className="text-sm font-semibold text-navy-900">
                            تحديث حالة الطلب
                          </legend>
                          <div className="flex flex-wrap gap-2">
                            {(['shortlisted', 'accepted', 'rejected'] as ApplicationStatus[]).map(
                              (statusOption) => {
                                const isSelected = draftStatus === statusOption;
                                return (
                                  <button
                                    key={statusOption}
                                    type="button"
                                    onClick={() => {
                                      setDraftStatus(statusOption);
                                      setCompanyError(null);
                                      setCompanyFeedback(null);
                                    }}
                                    className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                                      isSelected
                                        ? statusOption === 'rejected'
                                          ? 'bg-red-700 text-white'
                                          : statusOption === 'accepted'
                                            ? 'bg-emerald-700 text-white'
                                            : 'bg-accent text-white'
                                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                  >
                                    {APPLICATION_STATUS_LABELS[statusOption]}
                                  </button>
                                );
                              }
                            )}
                          </div>
                        </fieldset>

                        {draftStatus === 'rejected' && (
                          <div className="space-y-2">
                            <label
                              htmlFor={`local-reason-${app.id}`}
                              className="block text-sm font-semibold text-navy-900"
                            >
                              سبب الرفض <span className="text-red-700">(مطلوب)</span>
                            </label>
                            <select
                              id={`local-reason-${app.id}`}
                              value={draftReason}
                              onChange={(e) => {
                                setDraftReason(e.target.value as RejectionReason | '');
                                setCompanyError(null);
                              }}
                              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-navy-900 focus:border-navy-700"
                            >
                              <option value="">اختر سبب الرفض...</option>
                              {REJECTION_REASON_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <label
                            htmlFor={`local-note-${app.id}`}
                            className="block text-sm font-medium text-navy-900"
                          >
                            ملاحظة قصيرة للباحث عن عمل (اختياري)
                          </label>
                          <textarea
                            id={`local-note-${app.id}`}
                            rows={2}
                            maxLength={280}
                            value={draftNote}
                            onChange={(e) => setDraftNote(e.target.value)}
                            placeholder="اكتب جملة مختصرة تساعد المرشح على الفهم أو التحسين..."
                            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-navy-700"
                          />
                        </div>

                        {companyError && (
                          <div
                            role="alert"
                            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900"
                          >
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                            <span>{companyError}</span>
                          </div>
                        )}

                        {companyFeedback && !companyError && (
                          <div
                            role="status"
                            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
                          >
                            {companyFeedback}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => handleSaveCompanyStatus(app.id)}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-navy-900 px-5 text-sm font-semibold text-white hover:bg-navy-800"
                        >
                          حفظ الحالة وإرسالها للباحث
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Local Demo First Gig Management */}
      <section className="space-y-5 border-t border-slate-200 pt-8">
        <div>
          <h2 className="font-display text-xl font-bold text-navy-900">
            إدارة المهام المدفوعة القصيرة — First Gig (تجريبي محلي)
          </h2>
          <p className="text-xs text-slate-600">
            انشر مهمة قصيرة أو أكّد إنجازها لتُضاف لجواز مهارات الباحث. الدفع يتم خارج التطبيق.
          </p>
        </div>

        {gigFeedback && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900"
          >
            {gigFeedback}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handlePostGig}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5"
          >
            <h3 className="font-display text-lg font-bold text-navy-900">
              نشر مهمة مدفوعة قصيرة
            </h3>

            <div className="space-y-1.5">
              <label htmlFor="local-gig-title" className="block text-sm font-medium text-navy-900">
                عنوان المهمة
              </label>
              <input
                id="local-gig-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: الرد على 15 استفسار عملاء تجريبياً"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-navy-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="local-gig-company" className="block text-sm font-medium text-navy-900">
                اسم الشركة
              </label>
              <input
                id="local-gig-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="مثال: مدار للاتصالات"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-navy-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="local-gig-scope" className="block text-sm font-medium text-navy-900">
                نطاق العمل المطلوب
              </label>
              <textarea
                id="local-gig-scope"
                rows={3}
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder="اشرح المطلوب تسليمه بالتحديد..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-navy-900"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="local-gig-deadline" className="block text-sm font-medium text-navy-900">
                  الموعد النهائي
                </label>
                <input
                  id="local-gig-deadline"
                  type="text"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  placeholder="مثال: خلال 3 أيام"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-navy-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="local-gig-pay" className="block text-sm font-medium text-navy-900">
                  المقابل المادي (ج.م)
                </label>
                <input
                  id="local-gig-pay"
                  type="number"
                  min={50}
                  step={50}
                  value={payEgp}
                  onChange={(e) => setPayEgp(e.target.value)}
                  placeholder="500"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-semibold tabular-nums text-navy-900"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="local-gig-skills" className="block text-sm font-medium text-navy-900">
                مهارات مرتبطة (اختياري، مفصولة بفاصلة)
              </label>
              <input
                id="local-gig-skills"
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="التواصل الواضح، حل المشكلات"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-navy-900"
              />
            </div>

            {gigFormError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                <span>{gigFormError}</span>
              </div>
            )}

            {gigFormSuccess && !gigFormError && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
              >
                {gigFormSuccess}
              </div>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-white hover:bg-navy-800"
            >
              <Plus className="h-4 w-4" />
              نشر المهمة
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <h3 className="font-display text-lg font-bold text-navy-900">
              مراجعة المهام وتأكيد الإنجاز
            </h3>

            {gigs.map((gig) => (
              <article
                key={gig.id}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      {gig.companyName} · {gig.payEgp.toLocaleString('en-US')} ج.م (خارج التطبيق) ·{' '}
                      {gig.deadline}
                    </p>
                    <h4 className="font-display text-base font-bold text-navy-900">{gig.title}</h4>
                  </div>
                  <span className={`text-xs font-bold ${getGigStatusClass(gig.status)}`}>
                    {GIG_STATUS_LABELS[gig.status]}
                  </span>
                </div>

                {gig.seekerSubmissionNote && (
                  <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                    <strong className="font-semibold text-navy-900">تسليم المرشح: </strong>
                    {gig.seekerSubmissionNote}
                  </p>
                )}

                {gig.status === 'completed' ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    تم تأكيد الإنجاز وإضافته لجواز مهارات المرشح
                  </p>
                ) : (
                  <div className="space-y-2.5 border-t border-slate-100 pt-3">
                    <input
                      type="text"
                      value={completionNotes[gig.id] || ''}
                      onChange={(e) =>
                        setCompletionNotes((prev) => ({
                          ...prev,
                          [gig.id]: e.target.value,
                        }))
                      }
                      placeholder="ملاحظة قصيرة عند تأكيد الإنجاز (اختياري)..."
                      aria-label={`ملاحظة تأكيد إنجاز المهمة ${gig.title}`}
                      className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-xs text-navy-900"
                    />
                    <button
                      type="button"
                      onClick={() => handleCompanyConfirmGig(gig.id)}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <BadgeCheck className="h-4 w-4" />
                      تأكيد إتمام المهمة وإضافتها لجواز المرشح
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
