import { ArrowLeft, Briefcase, Layers, ShieldCheck, Wallet } from 'lucide-react';
import type { SeekerTab } from '../types';

interface AboutProjectStepProps {
  onNavigate: (tab: SeekerTab) => void;
}

export function AboutProjectStep({ onNavigate }: AboutProjectStepProps) {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-sm font-medium text-accent-ink">
          رؤية المشروع ونموذج العمل المقترح
        </p>
        <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
          عن مشروع JobLink
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-slate-600">
          منصة توظيف مبنية على المهارات للشباب في مصر، تبدأ بقطاع خدمة العملاء
          لحل مشكلات التحيّز في الفرز الأولي، وغموض الراتب الصافي بعد المواصلات،
          واختفاء الطلبات بدون رد.
        </p>
      </header>

      {/* Proposed Business Model */}
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-accent" />
            <h2 className="font-display text-xl font-bold text-navy-900">
              نموذج العمل المقترح (مقترح مبدئي)
            </h2>
          </div>
          <span className="rounded-lg bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-ink">
            مقترح — غير مفعّل مالياً في النسخة التجريبية
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <article className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5">
            <h3 className="font-display text-base font-bold text-navy-900">
              للباحث عن عمل: مجاني بالكامل
            </h3>
            <p className="text-sm leading-relaxed text-slate-700">
              استخراج المهارات، وإجراء المهمة العملية، وبناء جواز المهارات، وحساب الراتب
              الحقيقي، والتقديم على الوظائف مجانية تماماً للباحث عن عمل دون أي رسوم.
            </p>
          </article>

          <article className="space-y-2 rounded-xl border border-navy-100 bg-navy-50/50 p-5">
            <h3 className="font-display text-base font-bold text-navy-900">
              للشركات: باقات اشتراك شهرية (مقترحة)
            </h3>
            <p className="text-sm leading-relaxed text-slate-700">
              نموذج اشتراك للشركات مقابل نشر الوظائف، والحصول على قائمة مختصرة
              مرتبة بأفضل 5 مرشحين وفق المهارات الفعلية، وأدوات متابعة الرد خلال 7 أيام
              لتقليل وقت الفرز الأولي.
            </p>
          </article>
        </div>
      </section>

      {/* Expansion Plan */}
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
          <Layers className="h-5 w-5 text-navy-800" />
          <h2 className="font-display text-xl font-bold text-navy-900">
            خطة التوسع المرحلية
          </h2>
        </div>

        <ol className="grid gap-4 md:grid-cols-3">
          <li className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-xs font-bold text-accent-ink">المرحلة الحالية</p>
            <h3 className="font-display text-base font-bold text-navy-900">
              خدمة العملاء في مصر
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              التركيز على وظائف خدمة العملاء (الدردشة، الهاتف، الدعم الفني المبدئي،
              والحسابات ثنائية اللغة) ببروتوكول مهارات موحد.
            </p>
          </li>

          <li className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-xs font-bold text-navy-700">المرحلة التالية</p>
            <h3 className="font-display text-base font-bold text-navy-900">
              المبيعات والدعم الميداني والإداري
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              توسيع كتالوج المهارات والمهام العملية ليشمل المبيعات، تنسيق العمليات،
              والأدوار الإدارية للمبتدئين في المحافظات.
            </p>
          </li>

          <li className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-xs font-bold text-navy-700">المرحلة المتقدمة</p>
            <h3 className="font-display text-base font-bold text-navy-900">
              تكامل الخادم واعتماد المهارات
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              نقل التقييمات والمطابقة إلى خادم آمن، وتفعيل تنبيهات الوظائف، ومقابلة
              تجريبية باللهجة المصرية، واعتماد المشرفين.
            </p>
          </li>
        </ol>
      </section>

      {/* Core Principles */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-navy-200 bg-navy-900 p-6 text-white sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <ShieldCheck className="h-4 w-4" />
            مبادئ ثابتة في التصميم
          </p>
          <p className="text-sm leading-relaxed text-navy-100">
            لا اختراع لمهارات غير مثبتة · الحسابات الحتمية في الكود وليس بالتخمين ·
            الخصوصية أولاً حتى موافقة الباحث.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('cv')}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap"
        >
          <Briefcase className="h-4 w-4" />
          ابدأ تجربة المنصة
          <ArrowLeft className="h-4 w-4" />
        </button>
      </section>
    </div>
  );
}
