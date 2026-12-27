import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarClock,
  Send,
  Wallet,
} from 'lucide-react';
import { GIG_STATUS_LABELS } from '../utils/firstGigs';
import { formatArabicDateTime } from '../utils/applications';
import type { FirstGig, GigStatus, SeekerTab } from '../types';

interface FirstGigStepProps {
  gigs: FirstGig[];
  onApplyGig: (gigId: string) => void;
  onSubmitGig: (gigId: string, note: string) => { ok: boolean; error?: string };
  onNavigate: (tab: SeekerTab) => void;
  onOpenCompanyWorkspace: () => void;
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

export function FirstGigStep({
  gigs,
  onApplyGig,
  onSubmitGig,
  onNavigate,
  onOpenCompanyWorkspace,
}: FirstGigStepProps) {
  const [submissionDrafts, setSubmissionDrafts] = useState<Record<string, string>>({});
  const [submissionErrors, setSubmissionErrors] = useState<Record<string, string>>({});
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  function handleSubmitWork(gigId: string) {
    setFeedbackMessage(null);
    const note = submissionDrafts[gigId] || '';
    const result = onSubmitGig(gigId, note);
    if (!result.ok) {
      setSubmissionErrors((prev) => ({
        ...prev,
        [gigId]: result.error || 'يرجى إدخال ملخص التسليم.',
      }));
      return;
    }
    setSubmissionErrors((prev) => {
      const next = { ...prev };
      delete next[gigId];
      return next;
    });
    setFeedbackMessage('تم تسليم المهمة بنجاح وبانتظار تأكيد الشركة للإنجاز.');
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-sm font-medium text-accent-ink">
            أول مهمة مدفوعة (First Gig) · بيانات تجريبية
          </p>
          <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            مهام قصيرة مدفوعة الأجر
          </h1>
          <p className="max-w-2xl text-base text-slate-600">
            فرصة عملية قصيرة بنطاق واضح وموعد تسليم وأجر محدد لإثبات قدرتك قبل التوظيف.
            عندما تؤكد الشركة الإنجاز، تُضاف المهمة مباشرةً إلى جواز مهاراتك.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCompanyWorkspace}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-navy-900 transition-colors hover:bg-slate-50 whitespace-nowrap"
        >
          <Building2 className="h-4 w-4 text-accent" />
          نشر وتأكيد المهام من لوحة الشركة
        </button>
      </header>

      {/* Clear Payment Outside App Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-accent-soft p-4 text-sm text-accent-ink">
        <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
        <p>
          <strong>تنبيه مهم عن الدفع:</strong> يتم دفع مقابل هذه المهام{' '}
          <strong className="font-semibold text-navy-900">خارج التطبيق</strong> مباشرةً
          بين الشركة والباحث عن عمل في هذه النسخة، ولا تقوم JobLink بتحصيل أو تحويل أي أموال.
        </p>
      </div>

      {feedbackMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900"
        >
          {feedbackMessage}
        </div>
      )}

      {/* SEEKER GIGS LIST */}
      <div className="grid gap-5 lg:grid-cols-2">
          {gigs.map((gig) => (
            <article
              key={gig.id}
              className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500">
                      {gig.companyName}
                      <span aria-hidden="true"> · </span>
                      {gig.field}
                      {gig.isDemo && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>بيانات تجريبية</span>
                        </>
                      )}
                    </p>
                    <h2 className="font-display text-lg font-bold leading-snug text-navy-900">
                      {gig.title}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold whitespace-nowrap ${getGigStatusClass(gig.status)}`}
                  >
                    {GIG_STATUS_LABELS[gig.status]}
                  </span>
                </div>

                {/* Scope */}
                <p className="text-sm leading-relaxed text-slate-700">
                  <strong className="font-semibold text-navy-900">النطاق المطلوب: </strong>
                  {gig.scope}
                </p>

                {/* Pay & Deadline */}
                <div className="grid grid-cols-2 gap-4 border-y border-slate-100 py-3">
                  <div>
                    <p className="text-xs text-slate-500">المقابل المادي (خارج التطبيق)</p>
                    <p className="font-display mt-0.5 text-lg font-bold text-navy-900 tabular-nums">
                      {gig.payEgp.toLocaleString('en-US')} ج.م
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">الموعد النهائي</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-navy-900">
                      <CalendarClock className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>{gig.deadline}</span>
                    </p>
                  </div>
                </div>

                {gig.relatedSkills.length > 0 && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-navy-900">مهارات مرتبطة: </span>
                    {gig.relatedSkills.join(' · ')}
                  </p>
                )}

                {gig.status === 'submitted' && gig.seekerSubmissionNote && (
                  <div className="rounded-xl bg-navy-50/70 p-3.5 text-xs text-navy-900">
                    <p className="font-semibold">ملخص تسليمك:</p>
                    <p className="mt-1 text-slate-700">{gig.seekerSubmissionNote}</p>
                    <p className="mt-2 text-slate-600">
                      بانتظار تأكيد الشركة لإنجاز المهمة وإضافتها لجواز مهاراتك.
                    </p>
                  </div>
                )}

                {gig.status === 'completed' && (
                  <div className="space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-900">
                    <p className="inline-flex items-center gap-1.5 font-semibold">
                      <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                      أكّدت الشركة الإنجاز وأُضيفت المهمة إلى جواز مهاراتك
                    </p>
                    {gig.completedAt && (
                      <p className="tabular-nums text-emerald-800">
                        تاريخ الاعتماد: {formatArabicDateTime(gig.completedAt)}
                      </p>
                    )}
                    {gig.companyCompletionNote && (
                      <p className="text-emerald-900">تعليق الشركة: {gig.companyCompletionNote}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="space-y-3 pt-1">
                {gig.status === 'open' && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyGig(gig.id);
                      setFeedbackMessage('تم تسجيل تقديمك للمهمة. يمكنك الآن كتابة ملخص التسليم عند الانتهاء.');
                    }}
                    className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
                  >
                    تقدّم للمهمة
                  </button>
                )}

                {gig.status === 'applied' && (
                  <div className="space-y-2.5">
                    <label
                      htmlFor={`gig-submit-${gig.id}`}
                      className="block text-xs font-semibold text-navy-900"
                    >
                      ملخص العمل المنجز أو رابط التسليم
                    </label>
                    <textarea
                      id={`gig-submit-${gig.id}`}
                      rows={2}
                      value={submissionDrafts[gig.id] || ''}
                      onChange={(e) => {
                        setSubmissionDrafts((prev) => ({
                          ...prev,
                          [gig.id]: e.target.value,
                        }));
                        if (submissionErrors[gig.id]) {
                          setSubmissionErrors((prev) => {
                            const next = { ...prev };
                            delete next[gig.id];
                            return next;
                          });
                        }
                      }}
                      placeholder="مثال: أنهيت تصنيف الشكاوى الـ 30 ولخصت أبرز 3 أسباب للتأخير..."
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-navy-700"
                    />
                    {submissionErrors[gig.id] && (
                      <p role="alert" className="text-xs font-medium text-red-700">
                        {submissionErrors[gig.id]}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSubmitWork(gig.id)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover"
                    >
                      <Send className="h-4 w-4" />
                      تسليم المهمة للمراجعة
                    </button>
                  </div>
                )}

                {gig.status === 'completed' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('passport')}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-navy-900 bg-white px-4 text-sm font-semibold text-navy-900 hover:bg-navy-50"
                  >
                    عرض المهمة في جواز المهارات
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
              </div>
            </article>
          ))}
      </div>
    </div>
  );
}
