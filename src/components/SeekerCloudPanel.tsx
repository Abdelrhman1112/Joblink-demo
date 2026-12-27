import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  applyToCloudJob,
  loadPublishedJobs,
  loadSeekerCloudApplications,
  loadSeekerPrivateInfo,
  saveSeekerPrivateInfo,
  saveSeekerSkillKeys,
  toggleIdentityConsentCloud,
  type CloudApplicationDoc,
  type CloudJobDoc,
} from '../services/joblinkDb';
import { computeCloudJobMatch, extractCanonicalSkillKeys, skillKeyToLabel } from '../utils/cloudRules';
import { APPLICATION_STATUS_LABELS } from '../utils/applications';
import type { CandidateSkill, HiddenPersonalInfo } from '../types';

interface SeekerCloudPanelProps {
  seekerUid: string;
  anonymousCode: string;
  defaultPrivateInfo: HiddenPersonalInfo;
  skills: CandidateSkill[];
  preliminaryScore: number | null;
}

const REVOCATION_NOTICE =
  'عند إلغاء الموافقة يتم حذف بياناتك الشخصية فوراً ولا تعود متاحة للشركة داخل JobLink، لكن ذلك لا يمسح أي بيانات شاهدتها الشركة أو حفظتها قبل وقت الإلغاء.';

export function SeekerCloudPanel({
  seekerUid,
  anonymousCode,
  defaultPrivateInfo,
  skills,
  preliminaryScore,
}: SeekerCloudPanelProps) {
  const [jobs, setJobs] = useState<CloudJobDoc[]>([]);
  const [myApps, setMyApps] = useState<CloudApplicationDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Private info form (fake demo values)
  const [fullName, setFullName] = useState(defaultPrivateInfo.fullName);
  const [gender, setGender] = useState(defaultPrivateInfo.gender);
  const [address, setAddress] = useState(defaultPrivateInfo.address);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Consent state per apply flow
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);
  const [identityConsent, setIdentityConsent] = useState(false);
  const [sharePhone, setSharePhone] = useState(false);
  const [shareEmail, setShareEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [publishedJobs, apps, priv] = await Promise.all([
        loadPublishedJobs(),
        loadSeekerCloudApplications(seekerUid),
        loadSeekerPrivateInfo(seekerUid),
      ]);
      setJobs(publishedJobs);
      setMyApps(apps);
      if (priv) {
        setFullName(priv.fullName);
        setGender(priv.gender);
        setAddress(priv.address);
        setPhone(priv.phone || '');
        setEmail(priv.email || '');
      }
    } catch {
      setError('تعذّر تحميل الوظائف الحقيقية المنشورة. تحقق من الاتصال وأعد المحاولة.');
    } finally {
      setLoading(false);
    }
  }, [seekerUid]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const mySkillKeys = extractCanonicalSkillKeys(skills);

  async function handleSubmitApplication(job: CloudJobDoc) {
    setError(null);
    setFeedback(null);
    setSubmitting(true);
    try {
      await saveSeekerSkillKeys({
        seekerId: seekerUid,
        anonymousCode,
        skills,
        preliminaryScore,
      });

      if (identityConsent) {
        await saveSeekerPrivateInfo({
          seekerId: seekerUid,
          fullName: fullName || 'اسم تجريبي',
          photoStatus: defaultPrivateInfo.photoStatus,
          gender: gender || 'غير محدد',
          address: address || 'القاهرة',
          phone,
          email,
        });
      }

      await applyToCloudJob({
        seekerId: seekerUid,
        anonymousCode,
        job,
        skills,
        preliminaryScore,
        identityConsent,
        privateInfo: identityConsent
          ? {
              fullName: fullName || 'اسم تجريبي',
              photoStatus: defaultPrivateInfo.photoStatus,
              gender: gender || 'غير محدد',
              address: address || 'القاهرة',
              sharePhone,
              phone,
              shareEmail,
              email,
            }
          : undefined,
      });

      setApplyingJobId(null);
      setIdentityConsent(false);
      setSharePhone(false);
      setShareEmail(false);
      setFeedback(
        identityConsent
          ? 'تم إرسال طلبك مع موافقتك على مشاركة البيانات المختارة.'
          : 'تم إرسال طلبك بشكل مجهول تماماً (مفاتيح المهارات فقط بدون أي بيانات شخصية).'
      );
      await loadAll();
    } catch {
      setError('تعذّر إرسال الطلب. تأكد أن الوظيفة ما زالت منشورة ومفتوحة وأعد المحاولة.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleConsent(app: CloudApplicationDoc, approve: boolean) {
    setError(null);
    setFeedback(null);
    try {
      if (approve) {
        await saveSeekerPrivateInfo({
          seekerId: seekerUid,
          fullName: fullName || 'اسم تجريبي',
          photoStatus: defaultPrivateInfo.photoStatus,
          gender: gender || 'غير محدد',
          address: address || 'القاهرة',
          phone,
          email,
        });
      }
      await toggleIdentityConsentCloud({
        application: app,
        approve,
        privateInfo: approve
          ? {
              fullName: fullName || 'اسم تجريبي',
              photoStatus: defaultPrivateInfo.photoStatus,
              gender: gender || 'غير محدد',
              address: address || 'القاهرة',
              sharePhone,
              phone,
              shareEmail,
              email,
            }
          : undefined,
      });
      setFeedback(
        approve
          ? 'تمت الموافقة ومشاركة البيانات المختارة مع الشركة.'
          : `تم إلغاء الموافقة وحذف سجل المشاركة فوراً. ${REVOCATION_NOTICE}`
      );
      await loadAll();
    } catch {
      setError('تعذّر تحديث موافقة مشاركة البيانات.');
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-navy-200 bg-navy-50/40 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-800">
            <Briefcase className="h-4 w-4 text-accent" />
            الوظائف المنشورة من شركات حقيقية (معتمدة من الإدارة)
          </p>
          <p className="text-xs text-slate-600">
            لا تُرسل أي بيانات شخصية أو نصوص حرة من السيرة الذاتية عند التقديم إلا بموافقتك الصريحة.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-navy-900"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          تحديث
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
          <span>{error}</span>
        </div>
      )}

      {feedback && !error && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" />
          جاري تحميل الوظائف المنشورة...
        </div>
      ) : jobs.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          لا توجد وظائف معتمدة من الإدارة بعد. بالأسفل تظهر الوظائف التجريبية بوضوح.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {jobs.map((job) => {
            const match = computeCloudJobMatch(mySkillKeys, job.requiredSkillKeys);
            const existingApp = myApps.find((a) => a.jobId === job.jobId);
            const isApplyOpen = applyingJobId === job.jobId;

            return (
              <article
                key={job.jobId}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-emerald-800">
                      وظيفة منشورة (معتمدة) · {job.companyName} · {job.district}، {job.city} · {job.workMode}
                    </p>
                    <h3 className="font-display text-lg font-bold text-navy-900">
                      {job.title}
                    </h3>
                  </div>
                  <p dir="ltr" className="font-display text-xl font-bold text-navy-900 tabular-nums">
                    {match.matchPercent}%
                  </p>
                </div>

                <p className="text-sm font-semibold text-navy-900 tabular-nums">
                  الراتب المعلن: {job.monthlySalaryEgp.toLocaleString('en-US')} ج.م
                </p>

                <p className="text-xs leading-relaxed text-slate-700">
                  <strong>يوم حقيقي في الوظيفة:</strong> {job.realDaySummary}
                </p>

                <p className="text-xs text-slate-600">
                  <strong>المهارات المطلوبة:</strong>{' '}
                  {job.requiredSkillKeys.map(skillKeyToLabel).join('، ')}
                </p>

                {existingApp ? (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                    <p className="inline-flex items-center gap-1.5 font-semibold text-navy-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                      تم التقديم · الحالة: {APPLICATION_STATUS_LABELS[existingApp.status]}
                    </p>
                    <p className="text-slate-600">{REVOCATION_NOTICE}</p>
                    <button
                      type="button"
                      onClick={() => void handleToggleConsent(existingApp, !existingApp.identityApproved)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold ${
                        existingApp.identityApproved
                          ? 'border border-red-200 bg-red-50 text-red-900'
                          : 'bg-navy-900 text-white'
                      }`}
                    >
                      {existingApp.identityApproved ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          إلغاء الموافقة وحذف بياناتي المشاركة
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          الموافقة على إظهار بياناتي للشركة
                        </>
                      )}
                    </button>
                  </div>
                ) : isApplyOpen ? (
                  <div className="space-y-3 rounded-xl border border-navy-100 bg-navy-50/60 p-4 text-xs">
                    <p className="inline-flex items-start gap-1.5 font-medium text-navy-900">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
                      <span>
                        بشكل افتراضي يُرسل طلبك بمفاتيح المهارات فقط (بدون اسم أو صورة أو نوع أو عنوان أو هاتف أو بريد).
                      </span>
                    </p>

                    <label className="flex min-h-[40px] cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={identityConsent}
                        onChange={(e) => setIdentityConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-navy-900"
                      />
                      <span>
                        أوافق على مشاركة بياناتي الشخصية التجريبية (الاسم، النوع، الصورة، العنوان) مع «{job.companyName}».
                      </span>
                    </label>

                    {identityConsent && (
                      <div className="space-y-2.5 border-t border-slate-200 pt-3">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="اسم تجريبي"
                            className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5"
                          />
                          <input
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="عنوان تجريبي"
                            className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5"
                          />
                        </div>

                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={sharePhone}
                            onChange={(e) => setSharePhone(e.target.checked)}
                            className="h-4 w-4 accent-navy-900"
                          />
                          <span>أوافق على مشاركة رقم هاتف تجريبي</span>
                        </label>
                        {sharePhone && (
                          <input
                            type="text"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="01000000000 (تجريبي)"
                            className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5"
                          />
                        )}

                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={shareEmail}
                            onChange={(e) => setShareEmail(e.target.checked)}
                            className="h-4 w-4 accent-navy-900"
                          />
                          <span>أوافق على مشاركة بريد إلكتروني تجريبي</span>
                        </label>
                        {shareEmail && (
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="fake@example.com"
                            className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5"
                          />
                        )}

                        <p className="text-[11px] leading-relaxed text-amber-900">
                          {REVOCATION_NOTICE}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleSubmitApplication(job)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-navy-900 px-4 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                      >
                        {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        تأكيد إرسال الطلب
                      </button>
                      <button
                        type="button"
                        onClick={() => setApplyingJobId(null)}
                        className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setApplyingJobId(job.jobId)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white hover:bg-navy-800"
                  >
                    التقديم على الوظيفة (بهوية مخفية افتراضياً)
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
