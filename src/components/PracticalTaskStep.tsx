import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { TASK_SCENARIOS, getSavedTaskExample } from '../data/demoJobs';
import type { SeekerTab, TaskEvaluationResult } from '../types';

interface PracticalTaskStepProps {
  latestEvaluation: TaskEvaluationResult | null;
  onSaveEvaluation: (result: TaskEvaluationResult) => void;
  onNavigate: (tab: SeekerTab) => void;
}

export function PracticalTaskStep({
  latestEvaluation,
  onSaveEvaluation,
  onNavigate,
}: PracticalTaskStepProps) {
  const [selectedScenarioId, setSelectedScenarioId] = useState(
    latestEvaluation?.scenarioId || TASK_SCENARIOS[0].id
  );
  const [responseText, setResponseText] = useState(latestEvaluation?.responseText || '');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [savedExamplePreview, setSavedExamplePreview] =
    useState<TaskEvaluationResult | null>(null);

  const scenario =
    TASK_SCENARIOS.find((item) => item.id === selectedScenarioId) || TASK_SCENARIOS[0];

  const wordCount = responseText.trim()
    ? responseText.trim().split(/\s+/).length
    : 0;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setValidationError(null);
    setApiError(null);

    const trimmed = responseText.trim();
    if (trimmed.length < 15) {
      setValidationError('اكتب ردّك الكامل للعميل (15 حرفاً على الأقل) قبل طلب التقييم.');
      return;
    }

    setIsEvaluating(true);
    try {
      const response = await fetch('/api/task/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioId: scenario.id,
          scenarioTitle: scenario.title,
          customerMessage: scenario.customerMessage,
          contextNotes: scenario.contextNotes,
          responseText: trimmed,
          language: scenario.language ?? 'ar',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setApiError(data?.error || 'تعذّر تقييم ردّك في الوقت الحالي.');
        return;
      }

      setSavedExamplePreview(null);
      onSaveEvaluation(data as TaskEvaluationResult);
    } catch {
      setApiError('تعذّر الوصول للخادم. تحقق من اتصال الإنترنت وأعد المحاولة.');
    } finally {
      setIsEvaluating(false);
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-sm font-medium text-accent-ink">
          الخطوة 2 · إثبات المهارة العملي
        </p>
        <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
          كيف ترد على عميل غاضب؟
        </h1>
        <p className="max-w-2xl text-base text-slate-600">
          ردّك يُقيّم بدرجة من 0 إلى 100 وفق معيار ثابت وشفاف: الوضوح (30%)، التعاطف (35%)،
          وحل المشكلات (35%). كل درجة تأتي مع سببها وعبارة من ردّك نفسه.
        </p>
      </header>

      {/* Scenario Selector Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="اختر موقف خدمة عملاء">
        {TASK_SCENARIOS.map((item, idx) => {
          const isSelected = item.id === scenario.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setSelectedScenarioId(item.id);
                setValidationError(null);
                setApiError(null);
                setSavedExamplePreview(null);
              }}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                isSelected
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-navy-700 hover:text-navy-900'
              }`}
            >
              موقف {idx + 1}: {item.channel}
            </button>
          );
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Scenario & Reply Form */}
        <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">
                {scenario.customerLabel}
                <span aria-hidden="true"> · </span>
                {scenario.channel}
              </p>
              <h2 className="font-display text-lg font-bold text-navy-900">
                {scenario.title}
              </h2>
            </div>

            <div
              dir={scenario.language === 'en' ? 'ltr' : 'rtl'}
              className={`rounded-xl bg-navy-50/70 p-4 text-base leading-relaxed text-navy-900 ${
                scenario.language === 'en' ? 'text-left' : 'text-right'
              }`}
            >
              {scenario.customerMessage}
            </div>
            {scenario.rubricSummary && (
              <p className="text-xs font-medium text-navy-800">{scenario.rubricSummary}</p>
            )}

            <div className="space-y-2 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-navy-900">
                معلومات النظام المتاحة لك:
              </p>
              <ul className="space-y-1.5 text-sm text-slate-600">
                {scenario.contextNotes.map((note) => (
                  <li key={note} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="customer-reply-textarea"
                className="text-sm font-semibold text-navy-900"
              >
                اكتب ردّك للعميل
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                {wordCount} كلمة
              </span>
            </div>

            <textarea
              id="customer-reply-textarea"
              dir={scenario.language === 'en' ? 'ltr' : 'rtl'}
              rows={6}
              value={responseText}
              onChange={(e) => {
                setResponseText(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder={
                scenario.language === 'en'
                  ? 'Example: Hello, I understand how urgent this is for your flight tonight...'
                  : 'مثال: أهلاً بك يا فندم، أعتذر لك بصدق عن هذا التأخير وأتفهم انزعاجك...'
              }
              className="w-full resize-y rounded-2xl border border-slate-300 bg-white p-4 text-base leading-relaxed text-navy-900 placeholder:text-slate-400 focus:border-navy-700"
            />
            <p className="text-xs text-slate-500">{scenario.targetHint}</p>

            {validationError && (
              <p role="alert" className="text-sm font-medium text-red-700">
                {validationError}
              </p>
            )}

            {apiError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
                <div className="space-y-2">
                  <p>{apiError}</p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-900 underline underline-offset-4"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      إعادة المحاولة
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavedExamplePreview(getSavedTaskExample(scenario.id))}
                      className="text-xs font-semibold text-navy-900 underline underline-offset-4"
                    >
                      عرض مثال محفوظ (وليس تقييماً حياً)
                    </button>
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isEvaluating}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:cursor-wait disabled:opacity-80 sm:w-auto"
            >
              {isEvaluating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري تقييم ردّك وفق المعايير الثابتة...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  قيّم ردّي (تقييم مبدئي)
                </>
              )}
            </button>
          </div>
        </form>

        {/* Rubric & Evaluation Results */}
        <aside className="space-y-5 lg:col-span-5">
          {savedExamplePreview ? (
            <div className="space-y-6 rounded-2xl border border-amber-300 bg-white p-5 sm:p-6">
              <div className="space-y-2 rounded-xl border border-amber-200 bg-accent-soft p-3.5 text-xs text-accent-ink">
                <p className="font-bold text-navy-900">
                  مثال محفوظ وليس تقييماً حياً
                </p>
                <p>
                  هذا المثال معروض للتوضيح فقط عند تعذّر التقييم الحي، ولا يُضاف أبداً إلى جواز مهاراتك الحقيقي.
                </p>
                <button
                  type="button"
                  onClick={() => setSavedExamplePreview(null)}
                  className="font-semibold text-navy-900 underline underline-offset-4"
                >
                  إغلاق المثال المحفوظ
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-medium text-amber-800">مثال محفوظ وليس تقييماً حياً</p>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    نموذج تقييم توضيحي
                  </h2>
                </div>
                <div className="text-left">
                  <span className="font-display text-4xl font-bold text-navy-900 tabular-nums">
                    {savedExamplePreview.totalScore}
                  </span>
                  <span className="text-sm font-medium text-slate-500 tabular-nums"> / 100</span>
                </div>
              </div>

              <div className="space-y-4">
                {savedExamplePreview.criteria.map((criterion) => (
                  <div key={criterion.key} className="space-y-1.5 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-navy-900">
                        {criterion.label} ({criterion.weightPercent}٪)
                      </span>
                      <span className="text-sm font-bold text-navy-900 tabular-nums">
                        {criterion.score} / 100
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{criterion.reason}</p>
                    <p className="text-xs text-slate-500">
                      دليل توضيحي: «{criterion.evidenceQuote}»
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : !latestEvaluation ? (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold text-navy-900">
                معيار التقييم الثابت (0 – 100)
              </h2>
              <p className="text-sm text-slate-600">
                بمجرد إرسال ردّك، ستظهر هنا درجتك المحسوبة برمجياً مع أسباب واضحة لكل معيار:
              </p>
              <dl className="divide-y divide-slate-100 text-sm">
                <div className="flex items-center justify-between py-3">
                  <dt className="font-semibold text-navy-900">الوضوح</dt>
                  <dd className="text-slate-600 tabular-nums">30٪ من الدرجة</dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="font-semibold text-navy-900">التعاطف</dt>
                  <dd className="text-slate-600 tabular-nums">35٪ من الدرجة</dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="font-semibold text-navy-900">حل المشكلات</dt>
                  <dd className="text-slate-600 tabular-nums">35٪ من الدرجة</dd>
                </div>
              </dl>
              <div className="flex items-start gap-2.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
                <span>
                  الذكاء الاصطناعي يقترح التقييم كأداة مساعدة فقط، والقرار النهائي يعود للشركة.
                  أي معيار يحقق 70٪ فأكثر تُوثّق مهارته في جواز مهاراتك.
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">نتيجة المهمة العملية</p>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    التقييم الكلي
                  </h2>
                </div>
                <div className="text-left">
                  <span className="font-display text-4xl font-bold text-navy-900 tabular-nums">
                    {latestEvaluation.totalScore}
                  </span>
                  <span className="text-sm font-medium text-slate-500 tabular-nums"> / 100</span>
                </div>
              </div>

              <div className="space-y-4">
                {latestEvaluation.criteria.map((criterion) => (
                  <div key={criterion.key} className="space-y-1.5 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-navy-900">
                        {criterion.label}
                        <span className="mr-1.5 text-xs font-normal text-slate-500 tabular-nums">
                          ({criterion.weightPercent}٪)
                        </span>
                      </span>
                      <span className="text-sm font-bold text-navy-900 tabular-nums">
                        {criterion.score} / 100
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          criterion.score >= 70 ? 'bg-navy-900' : 'bg-accent'
                        }`}
                        style={{ width: `${criterion.score}%` }}
                      />
                    </div>
                    <p className="text-sm text-slate-700">{criterion.reason}</p>
                    {criterion.evidenceQuote && (
                      <p className="text-xs text-slate-500">
                        دليل من ردّك: «{criterion.evidenceQuote}»
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {latestEvaluation.strengths.length > 0 && (
                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <p className="text-sm font-semibold text-navy-900">نقاط قوة واضحة:</p>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {latestEvaluation.strengths.map((strength) => (
                      <li key={strength} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
                        <span>{strength}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {latestEvaluation.improvementTip && (
                <div className="rounded-xl bg-accent-soft p-4 text-sm text-accent-ink">
                  <span className="font-semibold">نصيحة للتحسين: </span>
                  {latestEvaluation.improvementTip}
                </div>
              )}

              <p className="text-xs text-slate-500">{latestEvaluation.aiNotice}</p>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => onNavigate('passport')}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
                >
                  افتح جواز المهارات
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('jobs')}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-navy-900 hover:bg-slate-50"
                >
                  عرض الوظائف
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
