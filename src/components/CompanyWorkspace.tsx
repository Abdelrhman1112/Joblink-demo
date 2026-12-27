import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  ListChecks,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  closeCompanyJob,
  createCompanyJob,
  loadApplicationEvents,
  loadCompanyJobApplications,
  loadCompanyJobs,
  loadIdentityShareForCompany,
  updateApplicationStatusCloud,
  updateCompanyJob,
  type CloudApplicationDoc,
  type CloudEventDoc,
  type CloudJobDoc,
  type CompanyDoc,
  type IdentityShareDoc,
  type JobReviewStatus,
} from '../services/joblinkDb';
import {
  CANONICAL_SKILL_MAPPINGS,
  rankTopShortlist,
  skillKeyToLabel,
} from '../utils/cloudRules';
import {
  APPLICATION_STATUS_LABELS,
  REJECTION_REASON_LABELS,
  REJECTION_REASON_OPTIONS,
} from '../utils/applications';
import type { ApplicationStatus, RejectionReason } from '../types';
import {
  LocalDemoCompanyPanel,
  type LocalDemoCompanyPanelProps,
} from './LocalDemoCompanyPanel';

interface CompanyWorkspaceProps {
  company: CompanyDoc | null;
  localDemo: LocalDemoCompanyPanelProps;
}

const REVIEW_STATUS_LABELS: Record<JobReviewStatus, string> = {
  pending_review: 'قيد مراجعة الإدارة',
  published: 'منشورة للباحثين',
  rejected_by_admin: 'مرفوضة من الإدارة',
};

function getReviewStatusClass(status: JobReviewStatus): string {
  switch (status) {
    case 'published':
      return 'text-emerald-800';
    case 'rejected_by_admin':
      return 'text-red-800';
    case 'pending_review':
      return 'text-accent-ink';
  }
}

export function CompanyWorkspace({ company, localDemo }: CompanyWorkspaceProps) {
  const [tab, setTab] = useState<'cloud' | 'local'>(company ? 'cloud' : 'local');

  if (!company) {
    return <LocalDemoCompanyPanel {...localDemo} />;
  }

  return (
    <div className="space-y-6">
      <div
        className="inline-flex items-center gap-1 rounded-xl bg-surface-muted p-1"
        role="tablist"
        aria-label="أوضاع لوحة الشركة"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'cloud'}
          onClick={() => setTab('cloud')}
          className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
            tab === 'cloud'
              ? 'bg-white text-navy-900 shadow-sm'
              : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          حساب الشركة السحابي
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'local'}
          onClick={() => setTab('local')}
          className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
            tab === 'local'
              ? 'bg-white text-navy-900 shadow-sm'
              : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          لوحة الشركة التجريبية (محلي)
        </button>
      </div>

      {tab === 'cloud' ? (
        <CloudCompanyWorkspace company={company} />
      ) : (
        <LocalDemoCompanyPanel {...localDemo} />
      )}
    </div>
  );
}

function CloudCompanyWorkspace({ company }: { company: CompanyDoc }) {
  const [jobs, setJobs] = useState<CloudJobDoc[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Job create/edit form state
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [companyField, setCompanyField] = useState(company.companyField || 'خدمة عملاء');
  const [monthlySalaryEgp, setMonthlySalaryEgp] = useState('9000');
  const [city, setCity] = useState(company.city || 'القاهرة');
  const [district, setDistrict] = useState('');
  const [workMode, setWorkMode] = useState<'حضوري' | 'هجين' | 'عن بُعد'>('هجين');
  const [shiftType, setShiftType] = useState('دوام كامل');
  const [selectedSkillKeys, setSelectedSkillKeys] = useState<string[]>([
    'clear_comm',
    'empathy',
    'problem_solving',
  ]);
  const [realDaySummary, setRealDaySummary] = useState('');
  const [hardestPartsText, setHardestPartsText] = useState('');
  const [savingJob, setSavingJob] = useState(false);

  // Shortlist & Applicant inspection state
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [applications, setApplications] = useState<CloudApplicationDoc[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [openedAppId, setOpenedAppId] = useState<string | null>(null);
  const [openedShare, setOpenedShare] = useState<IdentityShareDoc | null>(null);
  const [openedEvents, setOpenedEvents] = useState<CloudEventDoc[]>([]);
  const [draftStatus, setDraftStatus] = useState<ApplicationStatus>('shortlisted');
  const [draftReason, setDraftReason] = useState<RejectionReason | ''>('');
  const [draftNote, setDraftNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const isApproved = company.verificationStatus === 'approved';

  const fetchJobs = useCallback(async () => {
    setLoadingJobs(true);
    setError(null);
    try {
      const list = await loadCompanyJobs(company.companyId);
      setJobs(list);
      setSelectedJobId((prev) => prev ?? list[0]?.jobId ?? null);
    } catch {
      setError('تعذّر تحميل وظائف الشركة. تحقق من الاتصال وأعد المحاولة.');
    } finally {
      setLoadingJobs(false);
    }
  }, [company.companyId]);

  useEffect(() => {
    void fetchJobs();
  }, [fetchJobs]);

  const fetchApplicationsForJob = useCallback(
    async (jobId: string) => {
      setLoadingApps(true);
      setError(null);
      try {
        const list = await loadCompanyJobApplications(company.companyId, jobId);
        setApplications(list);
      } catch {
        setError('تعذّر تحميل المتقدمين لهذه الوظيفة.');
      } finally {
        setLoadingApps(false);
      }
    },
    [company.companyId]
  );

  useEffect(() => {
    if (!selectedJobId) {
      setApplications([]);
      return;
    }
    setOpenedAppId(null);
    setOpenedShare(null);
    setOpenedEvents([]);
    void fetchApplicationsForJob(selectedJobId);
  }, [selectedJobId, fetchApplicationsForJob]);

  const shortlist = useMemo(() => {
    return rankTopShortlist(
      applications.map((a) => ({
        applicationId: a.applicationId,
        anonymousCode: a.anonymousCode,
        matchPercent: a.matchPercent,
        matchedSkillKeys: a.matchedSkillKeys,
        missingSkillKeys: a.missingSkillKeys,
        preliminaryScore: a.preliminaryScore ?? null,
        status: a.status,
        rejectionReason: a.rejectionReason ?? null,
        identityApproved: a.identityApproved,
        createdAtMs: a.createdAt?.toMillis() ?? 0,
      })),
      5
    );
  }, [applications]);

  function toggleSkillKey(key: string) {
    setSelectedSkillKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function resetJobForm() {
    setEditingJobId(null);
    setTitle('');
    setDistrict('');
    setRealDaySummary('');
    setHardestPartsText('');
    setMonthlySalaryEgp('9000');
    setSelectedSkillKeys(['clear_comm', 'empathy', 'problem_solving']);
  }

  function startEditJob(job: CloudJobDoc) {
    setEditingJobId(job.jobId);
    setTitle(job.title);
    setCompanyField(job.companyField || company.companyField);
    setMonthlySalaryEgp(String(job.monthlySalaryEgp));
    setCity(job.city);
    setDistrict(job.district);
    setWorkMode(job.workMode);
    setShiftType(job.shiftType || 'دوام كامل');
    setSelectedSkillKeys(job.requiredSkillKeys);
    setRealDaySummary(job.realDaySummary);
    setHardestPartsText(job.hardestParts.join('\n'));
    setFeedback(null);
    setError(null);
  }

  async function handleSaveJob(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setFeedback(null);

    if (!isApproved) {
      setError('يجب أن تعتمد الإدارة حساب الشركة قبل نشر أي وظيفة.');
      return;
    }
    if (title.trim().length < 3 || district.trim().length < 2 || realDaySummary.trim().length < 10) {
      setError('أكمل المسمى الوظيفي، المنطقة، ووصف «يوم حقيقي في الوظيفة» (10 أحرف على الأقل).');
      return;
    }
    if (selectedSkillKeys.length === 0) {
      setError('اختر مهارة واحدة مطلوبة على الأقل من القائمة.');
      return;
    }

    const draft = {
      title,
      companyField,
      requiredSkillKeys: selectedSkillKeys,
      monthlySalaryEgp: Number(monthlySalaryEgp) || 0,
      city,
      district,
      workMode,
      shiftType,
      realDaySummary,
      hardestParts: hardestPartsText.split('\n').map((s) => s.trim()).filter(Boolean),
    };

    setSavingJob(true);
    try {
      if (editingJobId) {
        await updateCompanyJob(editingJobId, draft);
        setFeedback('تم حفظ التعديلات وإعادة الوظيفة إلى «قيد مراجعة الإدارة» قبل إعادة النشر.');
      } else {
        const newId = await createCompanyJob(company, draft);
        setSelectedJobId(newId);
        setFeedback('تم حفظ الوظيفة بحالة «قيد مراجعة الإدارة». لن تظهر للباحثين إلا بعد اعتمادها من المشرف.');
      }
      resetJobForm();
      await fetchJobs();
    } catch {
      setError('تعذّر حفظ الوظيفة. تأكد من صحة الحقول وحالة اعتماد الشركة.');
    } finally {
      setSavingJob(false);
    }
  }

  async function handleCloseJob(jobId: string) {
    setError(null);
    try {
      await closeCompanyJob(jobId);
      setFeedback('تم إغلاق الوظيفة بنجاح.');
      await fetchJobs();
    } catch {
      setError('تعذّر إغلاق الوظيفة.');
    }
  }

  async function handleOpenApplicant(app: CloudApplicationDoc) {
    setOpenedAppId(app.applicationId);
    setOpenedShare(null);
    setDraftStatus(app.status === 'sent' || app.status === 'viewed' ? 'shortlisted' : app.status);
    setDraftReason(app.rejectionReason ?? '');
    setDraftNote(app.rejectionNote ?? '');
    setError(null);
    setFeedback(null);

    try {
      // Automatically transition sent -> viewed using server request.time + append-only event.
      if (app.status === 'sent') {
        await updateApplicationStatusCloud({
          application: app,
          nextStatus: 'viewed',
        });
        if (selectedJobId) await fetchApplicationsForJob(selectedJobId);
        setFeedback('تم فتح الملف وتحديث الحالة تلقائياً إلى «تمت المشاهدة».');
      }

      if (app.identityApproved) {
        const share = await loadIdentityShareForCompany(app.applicationId);
        setOpenedShare(share);
      }

      const events = await loadApplicationEvents(app.applicationId);
      setOpenedEvents(events);
    } catch {
      setError('تعذّر تحميل تفاصيل المتقدم.');
    }
  }

  async function handleSaveStatus(app: CloudApplicationDoc) {
    setError(null);
    setFeedback(null);
    if (draftStatus === 'rejected' && !draftReason) {
      setError('يجب اختيار سبب الرفض قبل الحفظ.');
      return;
    }

    setUpdatingStatus(true);
    try {
      await updateApplicationStatusCloud({
        application: app,
        nextStatus: draftStatus,
        rejectionReason: draftStatus === 'rejected' ? (draftReason as RejectionReason) : undefined,
        rejectionNote: draftNote,
      });
      setFeedback(`تم تحديث حالة الطلب إلى «${APPLICATION_STATUS_LABELS[draftStatus]}».`);
      if (selectedJobId) await fetchApplicationsForJob(selectedJobId);
      const events = await loadApplicationEvents(app.applicationId);
      setOpenedEvents(events);
    } catch {
      setError('تعذّر تحديث حالة الطلب.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-sm font-medium text-accent-ink">
          لوحة الشركة · بيانات تجريبية
        </p>
        <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
          {company.companyName}
        </h1>
        <div
          className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${
            isApproved
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-200 bg-accent-soft text-accent-ink'
          }`}
        >
          {isApproved ? (
            <>
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <p>
                <strong>الشركة معتمدة:</strong> يمكنك نشر الوظائف ومراجعة أفضل 5 متقدمين.
                كل وظيفة جديدة أو معدّلة تدخل تلقائياً حالة «قيد مراجعة الإدارة» ولا تظهر للباحثين قبل نشرها من المشرف.
              </p>
            </>
          ) : (
            <>
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <p>
                <strong>حساب الشركة {company.verificationStatus === 'suspended' ? 'معلّق' : 'بانتظار اعتماد الإدارة'}:</strong>{' '}
                لا يمكنك نشر وظائف إلا بعد موافقة المشرف من لوحة الإدارة.
              </p>
            </>
          )}
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => void fetchJobs()}
            className="inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            إعادة المحاولة
          </button>
        </div>
      )}

      {feedback && !error && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          {feedback}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Post / Edit Job Form */}
        <form
          onSubmit={(e) => void handleSaveJob(e)}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-navy-800" />
              <h2 className="font-display text-lg font-bold text-navy-900">
                {editingJobId ? 'تعديل الوظيفة (يُعاد للمراجعة)' : 'نشر وظيفة جديدة'}
              </h2>
            </div>
            {editingJobId && (
              <button
                type="button"
                onClick={resetJobForm}
                className="text-xs font-semibold text-slate-600 underline"
              >
                إلغاء التعديل
              </button>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="cj-title" className="block text-sm font-medium text-navy-900">
              المسمى الوظيفي
            </label>
            <input
              id="cj-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: أخصائي خدمة عملاء (دردشة)"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="cj-salary" className="block text-sm font-medium text-navy-900">
                الراتب الشهري (ج.م)
              </label>
              <input
                id="cj-salary"
                type="number"
                min={1000}
                max={200000}
                value={monthlySalaryEgp}
                onChange={(e) => setMonthlySalaryEgp(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm font-semibold tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cj-mode" className="block text-sm font-medium text-navy-900">
                نظام العمل
              </label>
              <select
                id="cj-mode"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as 'حضوري' | 'هجين' | 'عن بُعد')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="حضوري">حضوري</option>
                <option value="هجين">هجين</option>
                <option value="عن بُعد">عن بُعد</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="cj-city" className="block text-sm font-medium text-navy-900">
                المدينة
              </label>
              <input
                id="cj-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="cj-district" className="block text-sm font-medium text-navy-900">
                المنطقة / الحي
              </label>
              <input
                id="cj-district"
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="مثال: مدينة نصر"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-navy-900">
              المهارات المطلوبة ({selectedSkillKeys.length})
            </legend>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {CANONICAL_SKILL_MAPPINGS.map((skill) => {
                const checked = selectedSkillKeys.includes(skill.key);
                return (
                  <label
                    key={skill.key}
                    className={`flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border px-2.5 text-xs ${
                      checked
                        ? 'border-navy-700 bg-navy-50 text-navy-900 font-medium'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSkillKey(skill.key)}
                      className="h-4 w-4 accent-navy-900"
                    />
                    <span>{skill.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1">
            <label htmlFor="cj-day" className="block text-sm font-medium text-navy-900">
              يوم حقيقي في الوظيفة
            </label>
            <textarea
              id="cj-day"
              rows={3}
              value={realDaySummary}
              onChange={(e) => setRealDaySummary(e.target.value)}
              placeholder="اشرح طبيعة اليوم العملي بصدق للباحث عن عمل..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="cj-hard" className="block text-sm font-medium text-navy-900">
              أصعب أجزاء الوظيفة (سطر لكل نقطة، اختياري)
            </label>
            <textarea
              id="cj-hard"
              rows={2}
              value={hardestPartsText}
              onChange={(e) => setHardestPartsText(e.target.value)}
              placeholder="مثال: ضغط الرسائل وقت الذروة"
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingJob || !isApproved}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-white hover:bg-navy-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {savingJob ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {editingJobId ? 'حفظ التعديل وإرساله للمراجعة' : 'إرسال الوظيفة لمراجعة الإدارة'}
          </button>
        </form>

        {/* Company Jobs & Top-5 Shortlist */}
        <div className="space-y-6 lg:col-span-7">
          <section className="space-y-3">
            <h2 className="font-display text-lg font-bold text-navy-900">
              وظائفك ({jobs.length})
            </h2>

            {loadingJobs ? (
              <div className="flex items-center gap-2 py-6 text-sm text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                جاري تحميل الوظائف...
              </div>
            ) : jobs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                لم تُنشئ أي وظيفة بعد.
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => {
                  const isSelected = selectedJobId === job.jobId;
                  return (
                    <article
                      key={job.jobId}
                      className={`space-y-2 rounded-2xl border bg-white p-4 transition-colors ${
                        isSelected ? 'border-navy-900' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs text-slate-500">
                            {job.district}، {job.city} · {job.workMode} ·{' '}
                            {job.monthlySalaryEgp.toLocaleString('en-US')} ج.م
                          </p>
                          <h3 className="font-display text-base font-bold text-navy-900">
                            {job.title}
                          </h3>
                        </div>
                        <span className={`text-xs font-bold ${getReviewStatusClass(job.reviewStatus)}`}>
                          {REVIEW_STATUS_LABELS[job.reviewStatus]}
                          {job.status === 'closed' ? ' (مغلقة)' : ''}
                        </span>
                      </div>

                      {job.adminNote && (
                        <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                          ملاحظة الإدارة: {job.adminNote}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-3 pt-1 text-xs">
                        <button
                          type="button"
                          onClick={() => setSelectedJobId(job.jobId)}
                          className="font-semibold text-navy-900 underline underline-offset-4"
                        >
                          عرض قائمة أفضل 5 متقدمين
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditJob(job)}
                          className="font-medium text-slate-700 underline underline-offset-4"
                        >
                          تعديل
                        </button>
                        {job.status === 'open' && (
                          <button
                            type="button"
                            onClick={() => void handleCloseJob(job.jobId)}
                            className="font-medium text-red-700 underline underline-offset-4"
                          >
                            إغلاق الوظيفة
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Top-5 Shortlist */}
          {selectedJobId && (
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ListChecks className="h-5 w-5 text-accent" />
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    القائمة القصيرة (أفضل 5 متقدمين)
                  </h2>
                </div>
                <span className="text-xs text-slate-500">
                  الترتيب محسوب برمجياً من مفاتيح المهارات فقط (بلا نص حر)
                </span>
              </div>

              {loadingApps ? (
                <div className="flex items-center gap-2 py-4 text-sm text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري تحميل المتقدمين...
                </div>
              ) : shortlist.length === 0 ? (
                <p className="py-4 text-sm text-slate-600">
                  لا يوجد متقدمون نشطون لهذه الوظيفة بعد.
                </p>
              ) : (
                <div className="space-y-4">
                  {shortlist.map((item) => {
                    const fullApp = applications.find(
                      (a) => a.applicationId === item.applicationId
                    )!;
                    const isOpen = openedAppId === item.applicationId;

                    return (
                      <article
                        key={item.applicationId}
                        className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="space-y-0.5">
                            <p className="text-sm font-bold text-navy-900 tabular-nums">
                              #{item.rank} · مرشح #{item.anonymousCode}
                            </p>
                            <p className="text-xs text-slate-600">
                              الحالة: <strong>{APPLICATION_STATUS_LABELS[item.status]}</strong>
                              {' · '}
                              <span dir="ltr" className="inline-block font-semibold text-navy-900 tabular-nums">
                                {item.matchPercent}%
                              </span>
                              {' · '}
                              {item.identityApproved
                                ? 'وافق على مشاركة بياناته'
                                : 'الهوية مخفية'}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleOpenApplicant(fullApp)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 text-xs font-semibold text-white hover:bg-navy-800"
                          >
                            {isOpen ? <UserCheck className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            {isOpen ? 'مفتوح' : 'فتح الملف'}
                          </button>
                        </div>

                        <ul className="space-y-1 text-xs text-slate-700">
                          {item.reasons.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>

                        {isOpen && (
                          <div className="space-y-4 border-t border-slate-200 pt-4">
                            <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                              <p className="mb-2 font-semibold text-navy-900">
                                البيانات الشخصية (لا تظهر إلا بموافقة المرشح):
                              </p>
                              {fullApp.identityApproved && openedShare ? (
                                <dl className="grid gap-1.5 sm:grid-cols-2">
                                  <div>
                                    <dt className="text-slate-500">الاسم</dt>
                                    <dd className="font-medium text-navy-900">{openedShare.fullName}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-slate-500">العنوان</dt>
                                    <dd className="font-medium text-navy-900">{openedShare.address}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-slate-500">النوع / الصورة</dt>
                                    <dd className="font-medium text-navy-900">
                                      {openedShare.gender} · {openedShare.photoStatus}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-slate-500">التواصل (حسب الموافقة)</dt>
                                    <dd className="font-medium text-navy-900">
                                      {openedShare.sharePhone && openedShare.phone
                                        ? openedShare.phone
                                        : 'الهاتف غير مُشارك'}
                                      {' · '}
                                      {openedShare.shareEmail && openedShare.email
                                        ? openedShare.email
                                        : 'البريد غير مُشارك'}
                                    </dd>
                                  </div>
                                </dl>
                              ) : (
                                <p className="text-slate-600">
                                  لم يوافق المرشح بعد على مشاركة بياناته الشخصية لهذه الوظيفة.
                                </p>
                              )}
                            </div>

                            <div className="space-y-2">
                              <p className="text-xs font-semibold text-navy-900">
                                المهارات المتطابقة (مفاتيح موحّدة فقط — بلا نص حر):
                              </p>
                              <p className="text-xs text-emerald-800">
                                {fullApp.matchedSkillKeys.length > 0
                                  ? fullApp.matchedSkillKeys.map(skillKeyToLabel).join('، ')
                                  : 'لا يوجد تطابق'}
                              </p>
                            </div>

                            {/* Status Update */}
                            <div className="space-y-3">
                              <div className="flex flex-wrap gap-2">
                                {(['shortlisted', 'accepted', 'rejected'] as ApplicationStatus[]).map(
                                  (opt) => (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => setDraftStatus(opt)}
                                      className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold ${
                                        draftStatus === opt
                                          ? opt === 'rejected'
                                            ? 'bg-red-700 text-white'
                                            : opt === 'accepted'
                                              ? 'bg-emerald-700 text-white'
                                              : 'bg-accent text-white'
                                          : 'border border-slate-300 bg-white text-slate-700'
                                      }`}
                                    >
                                      {APPLICATION_STATUS_LABELS[opt]}
                                    </button>
                                  )
                                )}
                              </div>

                              {draftStatus === 'rejected' && (
                                <select
                                  value={draftReason}
                                  onChange={(e) => setDraftReason(e.target.value as RejectionReason | '')}
                                  aria-label="سبب الرفض"
                                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                                >
                                  <option value="">اختر سبب الرفض (مطلوب)...</option>
                                  {REJECTION_REASON_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              )}

                              <input
                                type="text"
                                value={draftNote}
                                onChange={(e) => setDraftNote(e.target.value)}
                                maxLength={280}
                                placeholder="ملاحظة قصيرة اختيارية..."
                                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                              />

                              <button
                                type="button"
                                disabled={updatingStatus}
                                onClick={() => void handleSaveStatus(fullApp)}
                                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-navy-900 px-4 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                              >
                                {updatingStatus && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                حفظ القرار
                              </button>
                            </div>

                            {openedEvents.length > 0 && (
                              <div className="space-y-1.5 border-t border-slate-200 pt-3">
                                <p className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900">
                                  <Clock className="h-3.5 w-3.5" />
                                  الخط الزمني (Append-only)
                                </p>
                                <ul className="space-y-1 text-xs text-slate-600">
                                  {openedEvents.map((ev) => (
                                    <li key={ev.eventId}>
                                      {APPLICATION_STATUS_LABELS[ev.status]}
                                      {ev.reason ? ` — ${REJECTION_REASON_LABELS[ev.reason]}` : ''}
                                      {ev.note ? `: ${ev.note}` : ''}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
