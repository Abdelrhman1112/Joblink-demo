import { useMemo } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  ListChecks,
  Send,
  XCircle,
} from 'lucide-react';
import {
  APPLICATION_STATUS_LABELS,
  REJECTION_REASON_LABELS,
  formatArabicDateTime,
  getSuggestedNextStep,
} from '../utils/applications';
import { calculateJobMatch } from '../utils/matching';
import { formatJobsCount } from '../utils/arabic';
import type {
  ApplicationRecord,
  ApplicationStatus,
  CandidateSkill,
  DemoJob,
  SeekerTab,
} from '../types';

interface ApplicationsStepProps {
  applications: ApplicationRecord[];
  jobs: DemoJob[];
  skills: CandidateSkill[];
  onSeedDemoApplication: () => void;
  onNavigate: (tab: SeekerTab) => void;
  onOpenCompanyWorkspace: () => void;
}

function StatusIcon({ status }: { status: ApplicationStatus }) {
  switch (status) {
    case 'sent':
      return <Send className="h-4 w-4 shrink-0 text-slate-600" />;
    case 'viewed':
      return <Eye className="h-4 w-4 shrink-0 text-navy-700" />;
    case 'shortlisted':
      return <ListChecks className="h-4 w-4 shrink-0 text-accent" />;
    case 'accepted':
      return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />;
    case 'rejected':
      return <XCircle className="h-4 w-4 shrink-0 text-red-700" />;
  }
}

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

export function ApplicationsStep({
  applications,
  jobs,
  skills,
  onSeedDemoApplication,
  onNavigate,
  onOpenCompanyWorkspace,
}: ApplicationsStepProps) {

  const enrichedApps = useMemo(() => {
    return applications
      .map((app) => {
        const job = jobs.find((item) => item.id === app.jobId);
        if (!job) return null;
        const match = calculateJobMatch(skills, job);
        const nextStep = getSuggestedNextStep(app, match.missingSkills);
        return { app, job, match, nextStep };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort(
        (a, b) =>
          new Date(b.app.updatedAt).getTime() - new Date(a.app.updatedAt).getTime()
      );
  }, [applications, jobs, skills]);

  const counts = useMemo(() => {
    return {
      total: enrichedApps.length,
      viewed: enrichedApps.filter((x) => x.app.status === 'viewed').length,
      shortlisted: enrichedApps.filter((x) => x.app.status === 'shortlisted').length,
      accepted: enrichedApps.filter((x) => x.app.status === 'accepted').length,
      rejected: enrichedApps.filter((x) => x.app.status === 'rejected').length,
    };
  }, [enrichedApps]);

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-sm font-medium text-accent-ink">
            تتبّع شفاف لكل طلب · بيانات تجريبية
          </p>
          <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            تتبّع الطلبات
          </h1>
          <p className="max-w-2xl text-base text-slate-600">
            تابع حالة كل طلب من لحظة الإرسال وحتى القرار النهائي مع سبب واضح وخطوة
            تالية مقترحة. لا يتم اختفاء أي طلب دون رد.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCompanyWorkspace}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-navy-900 transition-colors hover:bg-slate-50 whitespace-nowrap"
        >
          <Building2 className="h-4 w-4 text-accent" />
          مراجعة الطلبات من لوحة الشركة
        </button>
      </header>

      {/* Summary Metrics Row */}
      {enrichedApps.length > 0 && (
        <section
          aria-label="ملخص حالات الطلبات"
          className="grid grid-cols-2 gap-4 border-y border-slate-200 py-4 sm:grid-cols-5"
        >
          <div>
            <p className="text-xs text-slate-500">إجمالي الطلبات</p>
            <p className="font-display mt-0.5 text-2xl font-bold text-navy-900 tabular-nums">
              {counts.total}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">تمت المشاهدة</p>
            <p className="font-display mt-0.5 text-2xl font-bold text-navy-800 tabular-nums">
              {counts.viewed}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">القائمة القصيرة</p>
            <p className="font-display mt-0.5 text-2xl font-bold text-accent-ink tabular-nums">
              {counts.shortlisted}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">مقبول</p>
            <p className="font-display mt-0.5 text-2xl font-bold text-emerald-800 tabular-nums">
              {counts.accepted}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">مرفوض</p>
            <p className="font-display mt-0.5 text-2xl font-bold text-red-800 tabular-nums">
              {counts.rejected}
            </p>
          </div>
        </section>
      )}

      {/* Empty State */}
      {enrichedApps.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Clock className="mx-auto mb-3 h-10 w-10 text-navy-700" />
          <h2 className="font-display text-lg font-bold text-navy-900">
            لا توجد طلبات قيد التتبّع بعد
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            عندما تبدي اهتمامك بأي وظيفة من صفحة «الوظائف المناسبة» وتوافق على إظهار بياناتك،
            سيظهر طلبك هنا فوراً مع جدول زمني كامل لكل تحديث.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-white hover:bg-navy-800"
            >
              تصفّح {formatJobsCount(jobs.length)}
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onSeedDemoApplication}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-medium text-navy-900 hover:bg-slate-50"
            >
              أضف طلباً تجريبياً للاختبار
            </button>
          </div>
        </section>
      ) : (
        /* SEEKER TIMELINE VIEW */
        <div className="space-y-6">
          {enrichedApps.map(({ app, job, match, nextStep }) => (
            <article
              key={app.id}
              className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start">
                <div className="space-y-1">
                  <p className="text-xs text-slate-500">
                    {job.companyName}
                    <span aria-hidden="true"> · </span>
                    {job.district}، {job.city}
                    <span aria-hidden="true"> · </span>
                    {job.workMode}
                    <span aria-hidden="true"> · </span>
                    <span>بيانات تجريبية</span>
                  </p>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    {job.title}
                  </h2>
                  <p className="text-xs text-slate-600 tabular-nums">
                    نسبة التطابق وقت المراجعة:{' '}
                    <span dir="ltr" className="inline-block font-semibold text-navy-900">
                      {match.matchPercent}%
                    </span>
                    <span aria-hidden="true"> · </span>
                    آخر تحديث: {formatArabicDateTime(app.updatedAt)}
                  </p>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 self-start text-sm font-bold ${getStatusTextClass(app.status)}`}
                >
                  <StatusIcon status={app.status} />
                  <span>{APPLICATION_STATUS_LABELS[app.status]}</span>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* Timeline */}
                <div className="space-y-3 lg:col-span-7">
                  <h3 className="text-sm font-semibold text-navy-900">
                    الخط الزمني للطلب
                  </h3>
                  <ol className="space-y-4">
                    {app.timeline.map((event) => (
                      <li key={event.id} className="flex items-start gap-3">
                        <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100">
                          <StatusIcon status={event.status} />
                        </span>
                        <div className="space-y-0.5 text-sm">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span
                              className={`font-semibold ${getStatusTextClass(event.status)}`}
                            >
                              {APPLICATION_STATUS_LABELS[event.status]}
                            </span>
                            <span className="text-xs text-slate-500 tabular-nums">
                              {formatArabicDateTime(event.at)}
                            </span>
                          </div>
                          {event.reason && (
                            <p className="text-xs font-semibold text-red-800">
                              السبب: {REJECTION_REASON_LABELS[event.reason]}
                            </p>
                          )}
                          {event.note && (
                            <p className="text-xs leading-relaxed text-slate-600">
                              {event.note}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Suggested Next Step */}
                <div className="space-y-3 rounded-xl bg-navy-50/70 p-4 lg:col-span-5">
                  <p className="text-xs font-semibold text-navy-800">
                    الخطوة التالية المقترحة
                  </p>
                  <h3 className="font-display text-base font-bold text-navy-900">
                    {nextStep.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-700">
                    {nextStep.description}
                  </p>
                  {app.status === 'rejected' && app.rejectionReason && (
                    <p className="text-xs text-red-800">
                      سبب الرفض المسجّل من الشركة:{' '}
                      <strong>{REJECTION_REASON_LABELS[app.rejectionReason]}</strong>
                    </p>
                  )}
                  {nextStep.targetTab && nextStep.actionLabel && (
                    <button
                      type="button"
                      onClick={() => onNavigate(nextStep.targetTab!)}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-navy-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
                    >
                      {nextStep.actionLabel}
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
