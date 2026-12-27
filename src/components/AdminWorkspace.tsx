import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Shield,
  XCircle,
} from 'lucide-react';
import {
  adminCompleteDeletionRequest,
  adminReviewJob,
  adminUpdateCompanyStatus,
  loadAllCompaniesForAdmin,
  loadAllJobsForAdmin,
  loadDeletionRequestsForAdmin,
  type CloudJobDoc,
  type CompanyDoc,
  type DeletionRequestDoc,
} from '../services/joblinkDb';
import { skillKeyToLabel } from '../utils/cloudRules';

interface AdminWorkspaceProps {
  adminUid: string;
}

export function AdminWorkspace({ adminUid }: AdminWorkspaceProps) {
  const [companies, setCompanies] = useState<CompanyDoc[]>([]);
  const [jobs, setJobs] = useState<CloudJobDoc[]>([]);
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequestDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, j, d] = await Promise.all([
        loadAllCompaniesForAdmin(),
        loadAllJobsForAdmin(),
        loadDeletionRequestsForAdmin(),
      ]);
      setCompanies(c);
      setJobs(j);
      setDeletionRequests(d);
    } catch {
      setError('تعذّر تحميل بيانات الإدارة. تأكد أن حسابك مسجّل في admins/{uid}.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  async function handleCompanyDecision(
    companyId: string,
    status: 'approved' | 'suspended'
  ) {
    setError(null);
    setFeedback(null);
    try {
      await adminUpdateCompanyStatus(companyId, status);
      setFeedback(
        status === 'approved'
          ? 'تم اعتماد الشركة بنجاح ويمكنها الآن إرسال الوظائف للمراجعة.'
          : 'تم تعليق حساب الشركة.'
      );
      await refreshAll();
    } catch {
      setError('تعذّر تحديث حالة الشركة.');
    }
  }

  async function handleJobDecision(
    jobId: string,
    decision: 'published' | 'rejected_by_admin'
  ) {
    setError(null);
    setFeedback(null);
    try {
      await adminReviewJob(jobId, adminUid, decision, adminNotes[jobId] || '');
      setFeedback(
        decision === 'published'
          ? 'تم نشر الوظيفة وهي الآن ظاهرة للباحثين عن عمل.'
          : 'تم رفض الوظيفة وتبقى مخفية عن الباحثين.'
      );
      await refreshAll();
    } catch {
      setError('تعذّر تحديث حالة مراجعة الوظيفة.');
    }
  }

  async function handleCompleteDeletion(requestId: string) {
    setError(null);
    try {
      await adminCompleteDeletionRequest(requestId);
      setFeedback('تم تحديث حالة طلب الحذف إلى مكتمل.');
      await refreshAll();
    } catch {
      setError('تعذّر تحديث طلب الحذف.');
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-ink">
            <Shield className="h-4 w-4" />
            لوحة الإدارة (صلاحية من admins/&#123;uid&#125; فقط)
          </p>
          <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            اعتماد الشركات ومراجعة الوظائف
          </h1>
          <p className="text-sm text-slate-600">
            لا تظهر أي وظيفة للباحثين قبل اعتمادها هنا. كما لا يُمنح دور الإدارة من التطبيق أبداً.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshAll()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-navy-900 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          تحديث البيانات
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
          <span>{error}</span>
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

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin" />
          جاري تحميل طلبات المراجعة...
        </div>
      ) : (
        <div className="space-y-8">
          {/* Companies Approval */}
          <section className="space-y-4">
            <h2 className="font-display text-lg font-bold text-navy-900">
              الشركات المسجّلة ({companies.length})
            </h2>
            {companies.length === 0 ? (
              <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                لا توجد شركات مسجّلة بعد.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {companies.map((c) => (
                  <article
                    key={c.companyId}
                    className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                          <Building2 className="h-3.5 w-3.5" />
                          {c.companyField} · {c.city}
                        </p>
                        <h3 className="font-display text-base font-bold text-navy-900">
                          {c.companyName}
                        </h3>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          c.verificationStatus === 'approved'
                            ? 'text-emerald-800'
                            : c.verificationStatus === 'suspended'
                              ? 'text-red-800'
                              : 'text-accent-ink'
                        }`}
                      >
                        {c.verificationStatus === 'approved'
                          ? 'معتمدة'
                          : c.verificationStatus === 'suspended'
                            ? 'معلّقة'
                            : 'قيد الانتظار'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {c.verificationStatus !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => void handleCompanyDecision(c.companyId, 'approved')}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          اعتماد الشركة
                        </button>
                      )}
                      {c.verificationStatus !== 'suspended' && (
                        <button
                          type="button"
                          onClick={() => void handleCompanyDecision(c.companyId, 'suspended')}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 text-xs font-semibold text-red-900 hover:bg-red-100"
                        >
                          <XCircle className="h-4 w-4" />
                          تعليق
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Jobs Review */}
          <section className="space-y-4">
            <h2 className="font-display text-lg font-bold text-navy-900">
              مراجعة الوظائف ({jobs.length})
            </h2>
            {jobs.length === 0 ? (
              <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                لا توجد وظائف مرسلة للمراجعة بعد.
              </p>
            ) : (
              <div className="space-y-4">
                {jobs.map((job) => (
                  <article
                    key={job.jobId}
                    className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500">
                          {job.companyName} · {job.district}، {job.city} · {job.workMode} ·{' '}
                          {job.monthlySalaryEgp.toLocaleString('en-US')} ج.م
                        </p>
                        <h3 className="font-display text-base font-bold text-navy-900">
                          {job.title}
                        </h3>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          job.reviewStatus === 'published'
                            ? 'text-emerald-800'
                            : job.reviewStatus === 'rejected_by_admin'
                              ? 'text-red-800'
                              : 'text-accent-ink'
                        }`}
                      >
                        {job.reviewStatus === 'published'
                          ? 'منشورة'
                          : job.reviewStatus === 'rejected_by_admin'
                            ? 'مرفوضة'
                            : 'بانتظار المراجعة'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700">
                      <strong>المهارات:</strong>{' '}
                      {job.requiredSkillKeys.map(skillKeyToLabel).join('، ')}
                    </p>
                    <p className="text-xs text-slate-700">
                      <strong>يوم حقيقي في الوظيفة:</strong> {job.realDaySummary}
                    </p>

                    <input
                      type="text"
                      value={adminNotes[job.jobId] ?? job.adminNote ?? ''}
                      onChange={(e) =>
                        setAdminNotes((prev) => ({
                          ...prev,
                          [job.jobId]: e.target.value,
                        }))
                      }
                      placeholder="ملاحظة مراجعة للشركة (اختياري)..."
                      className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-xs"
                    />

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleJobDecision(job.jobId, 'published')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        اعتماد ونشر الوظيفة
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleJobDecision(job.jobId, 'rejected_by_admin')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-900 hover:bg-red-100"
                      >
                        <XCircle className="h-4 w-4" />
                        رفض وإبقاءها مخفية
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Pending Account Deletion Requests */}
          {deletionRequests.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-navy-900">
                طلبات حذف الحسابات ({deletionRequests.length})
              </h2>
              <div className="space-y-2">
                {deletionRequests.map((req) => (
                  <div
                    key={req.requestId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 text-xs"
                  >
                    <span>
                      طلب #{req.requestId} · الدور: {req.role === 'company' ? 'شركة' : 'باحث'} · الحالة:{' '}
                      <strong>{req.status === 'completed' ? 'مكتمل' : 'قيد معالجة الإدارة'}</strong>
                    </span>
                    {req.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => void handleCompleteDeletion(req.requestId)}
                        className="rounded-lg bg-navy-900 px-3 py-1.5 font-semibold text-white"
                      >
                        تحديد كمكتمل
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
