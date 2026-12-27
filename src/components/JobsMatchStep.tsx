import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDashed,
  Clock,
  Compass,
  Eye,
  EyeOff,
  MessageSquareReply,
  Search,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { CUSTOMER_SERVICE_SKILLS } from '../data/skillsCatalog';
import { formatDaysCount, formatJobsCount } from '../utils/arabic';
import {
  calculateRealSalary,
  findOneSkillAway,
  matchAndSortJobs,
  resolveJobCommute,
} from '../utils/matching';
import { APPLICATION_STATUS_LABELS } from '../utils/applications';
import type {
  ApplicationRecord,
  CandidateSkill,
  CommuteSettings,
  CompletedGigRecord,
  DemoJob,
  SeekerTab,
} from '../types';

interface JobsMatchStepProps {
  skills: CandidateSkill[];
  jobs: DemoJob[];
  completedGigs: CompletedGigRecord[];
  commute: CommuteSettings;
  perJobCommuteOverrides: Record<string, { dailyCostEgp: number; dailyMinutes: number }>;
  approvedJobIds: string[];
  applications: ApplicationRecord[];
  onUpdateCommute: (next: Partial<CommuteSettings>) => void;
  onUpdateJobCommute: (jobId: string, override: { dailyCostEgp: number; dailyMinutes: number } | null) => void;
  onToggleApproveJob: (jobId: string) => void;
  onNavigate: (tab: SeekerTab) => void;
}

type JobFilter = 'all' | 'strong' | 'salary' | 'remote';

function formatEgp(value: number): string {
  return `${Math.round(value).toLocaleString('en-US')} ج.م`;
}

export function JobsMatchStep({
  skills,
  jobs,
  completedGigs,
  commute,
  perJobCommuteOverrides,
  approvedJobIds,
  applications,
  onUpdateCommute,
  onUpdateJobCommute,
  onToggleApproveJob,
  onNavigate,
}: JobsMatchStepProps) {
  const [filter, setFilter] = useState<JobFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [focusOneSkillIds, setFocusOneSkillIds] = useState<string[] | null>(null);
  const [expandedDayJobId, setExpandedDayJobId] = useState<string | null>(null);
  const [expandedCommuteJobId, setExpandedCommuteJobId] = useState<string | null>(null);

  const matchedJobs = useMemo(
    () => matchAndSortJobs(skills, jobs, completedGigs),
    [skills, jobs, completedGigs]
  );

  const oneSkillAway = useMemo(
    () => findOneSkillAway(skills, jobs, 80),
    [skills, jobs]
  );

  const oneSkillHint = useMemo(() => {
    if (!oneSkillAway) return null;
    return (
      CUSTOMER_SERVICE_SKILLS.find((s) => s.label === oneSkillAway.skill)
        ?.learningHint ?? null
    );
  }, [oneSkillAway]);

  const enrichedJobs = useMemo(() => {
    return matchedJobs.map((item) => {
      const override = perJobCommuteOverrides[item.job.id];
      const resolvedCommute = resolveJobCommute({
        job: item.job,
        commute,
        perJobOverride: override,
      });

      const salary = calculateRealSalary(
        item.job.monthlySalaryEgp,
        resolvedCommute.dailyCostEgp,
        resolvedCommute.dailyMinutes,
        commute.workDaysPerMonth
      );

      return {
        ...item,
        salary,
        dailyCost: resolvedCommute.dailyCostEgp,
        dailyMinutes: resolvedCommute.dailyMinutes,
        commuteSource: resolvedCommute.source,
        isCommuteEstimate: resolvedCommute.isEstimate,
        hasOverride: Boolean(override),
      };
    });
  }, [matchedJobs, commute, perJobCommuteOverrides]);

  const filteredJobs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    let list = enrichedJobs.filter((item) => {
      if (focusOneSkillIds && !focusOneSkillIds.includes(item.job.id)) {
        return false;
      }
      if (filter === 'strong' && item.matchPercent < 60) return false;
      if (filter === 'remote' && item.job.workMode === 'حضوري') return false;
      if (query) {
        const hay = `${item.job.title} ${item.job.companyName} ${item.job.district} ${item.job.city} ${item.job.requiredSkills.join(' ')}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (filter === 'salary') {
      list = [...list].sort(
        (a, b) => b.salary.realSalaryEgp - a.salary.realSalaryEgp
      );
    }

    return list;
  }, [enrichedJobs, filter, searchQuery, focusOneSkillIds]);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-sm font-medium text-accent-ink">
          وظائف خدمة عملاء · جميع الوظائف والرواتب المعروضة هنا بيانات تجريبية
        </p>
        <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
          الوظائف المناسبة لمهاراتك
        </h1>
        <p className="max-w-2xl text-base text-slate-600">
          نسبة التطابق محسوبة برمجياً من مهاراتك المؤكّدة والموثّقة فقط. أدخل تكلفة
          ووقت مواصلاتك اليومية لترى <strong className="text-navy-900">الراتب الحقيقي</strong> لكل وظيفة.
        </p>
      </header>

      {skills.length === 0 && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-200 bg-accent-soft p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-base font-semibold text-navy-900">
              لم تضف مهاراتك بعد — النسب الآن 0٪
            </p>
            <p className="text-sm text-accent-ink">
              ارفع سيرتك الذاتية أو جرّب السيرة التجريبية لترى تطابقاً دقيقاً ومهارة واحدة تفصلك.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cv')}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-white hover:bg-navy-800 whitespace-nowrap"
          >
            أضف مهاراتك الآن
            <ArrowLeft className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* One Skill Away Spotlight */}
      {oneSkillAway && (
        <section className="rounded-2xl border border-navy-800 bg-navy-900 p-5 text-white sm:p-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
                <TrendingUp className="h-4 w-4" />
                <span>مهارة واحدة تفصلك (One Skill Away)</span>
              </div>
              <h2 className="font-display text-xl font-bold leading-snug sm:text-2xl">
                إضافة «{oneSkillAway.skill}»{' '}
                {oneSkillAway.unlockedCount > 0 ? (
                  <span className="tabular-nums">
                    ترفع تطابقك إلى 80% فأكثر في {formatJobsCount(oneSkillAway.unlockedCount)}
                  </span>
                ) : (
                  <span className="tabular-nums">
                    ترفع نسبتك في {formatJobsCount(oneSkillAway.affectedJobIds.length)}
                  </span>
                )}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-navy-100">
                {oneSkillAway.newlyPerfectCount > 0 && (
                  <>
                    تصل بها إلى تطابق 100% في{' '}
                    <span className="font-semibold tabular-nums">
                      {formatJobsCount(oneSkillAway.newlyPerfectCount)}
                    </span>
                    .{' '}
                  </>
                )}
                متوسط الزيادة في التطابق:{' '}
                <span dir="ltr" className="inline-block font-semibold tabular-nums">
                  +{oneSkillAway.averageMatchGain}%
                </span>
                .
                {oneSkillHint && <> {oneSkillHint}</>}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              {focusOneSkillIds ? (
                <button
                  type="button"
                  onClick={() => setFocusOneSkillIds(null)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/25 px-4 text-sm font-medium text-white hover:bg-white/10 whitespace-nowrap"
                >
                  عرض كل الوظائف
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setFocusOneSkillIds(oneSkillAway.affectedJobIds)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap"
                >
                  اعرض الوظائف المتأثرة ({oneSkillAway.affectedJobIds.length})
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Real Salary Commute Controls */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-navy-800" />
            <h2 className="font-display text-lg font-bold text-navy-900">
              حاسبة الراتب الحقيقي
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs text-slate-600">
              {commute.useCustomGlobal
                ? 'تستخدم الآن قيمتك المخصّصة لكل الوظائف غير المعدّلة منفردة.'
                : 'تستخدم كل وظيفة تقديراً مبدئياً لمواصلاتها، وأي تعديل هنا يتجاوز التقدير.'}
            </p>
            {commute.useCustomGlobal && (
              <button
                type="button"
                onClick={() =>
                  onUpdateCommute({
                    useCustomGlobal: false,
                    dailyCostEgp: 50,
                    dailyMinutes: 60,
                  })
                }
                className="text-xs font-semibold text-navy-800 underline underline-offset-4 hover:text-accent-ink"
              >
                العودة لتقديرات الوظائف
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label
              htmlFor="commute-cost-input"
              className="block text-sm font-medium text-navy-900"
            >
              تكلفة المواصلات يومياً (تخصيص عام)
            </label>
            <div className="relative flex items-center">
              <input
                id="commute-cost-input"
                type="number"
                min={0}
                max={1000}
                step={5}
                value={commute.dailyCostEgp}
                onChange={(e) =>
                  onUpdateCommute({
                    dailyCostEgp: Math.max(0, Number(e.target.value) || 0),
                    useCustomGlobal: true,
                  })
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 text-base font-semibold text-navy-900 tabular-nums focus:border-navy-700 focus:bg-white"
              />
              <span className="pointer-events-none absolute left-3 text-xs text-slate-500">
                ج.م / يوم
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="commute-minutes-input"
              className="block text-sm font-medium text-navy-900"
            >
              وقت المواصلات يومياً (تخصيص عام)
            </label>
            <div className="relative flex items-center">
              <input
                id="commute-minutes-input"
                type="number"
                min={0}
                max={360}
                step={5}
                value={commute.dailyMinutes}
                onChange={(e) =>
                  onUpdateCommute({
                    dailyMinutes: Math.max(0, Number(e.target.value) || 0),
                    useCustomGlobal: true,
                  })
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 text-base font-semibold text-navy-900 tabular-nums focus:border-navy-700 focus:bg-white"
              />
              <span className="pointer-events-none absolute left-3 text-xs text-slate-500">
                دقيقة / يوم
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="workdays-input"
              className="block text-sm font-medium text-navy-900"
            >
              أيام العمل شهرياً
            </label>
            <div className="relative flex items-center">
              <input
                id="workdays-input"
                type="number"
                min={1}
                max={31}
                value={commute.workDaysPerMonth}
                onChange={(e) =>
                  onUpdateCommute({
                    workDaysPerMonth: Math.max(
                      1,
                      Math.min(31, Number(e.target.value) || 22)
                    ),
                  })
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 text-base font-semibold text-navy-900 tabular-nums focus:border-navy-700 focus:bg-white"
              />
              <span className="pointer-events-none absolute left-3 text-xs text-slate-500">
                يوم
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-surface-muted p-1">
          {[
            { id: 'all' as JobFilter, label: 'الكل' },
            { id: 'strong' as JobFilter, label: 'تطابق 60% فأكثر' },
            { id: 'salary' as JobFilter, label: 'أعلى راتب حقيقي' },
            { id: 'remote' as JobFilter, label: 'هجين / عن بُعد' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                filter === item.id
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالمنطقة أو المسمى..."
            aria-label="ابحث في الوظائف"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pr-9 pl-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-navy-700"
          />
        </div>
      </div>

      {/* Job Cards */}
      {filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Compass className="mx-auto mb-3 h-9 w-9 text-slate-400" />
          <h2 className="font-display text-lg font-bold text-navy-900">
            لا توجد وظائف مطابقة لهذا الفلتر
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            جرّب تغيير كلمة البحث أو إعادة عرض كل الوظائف.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearchQuery('');
              setFocusOneSkillIds(null);
            }}
            className="mt-4 min-h-[44px] rounded-xl bg-navy-900 px-5 text-sm font-medium text-white hover:bg-navy-800"
          >
            إعادة عرض كل الوظائف
          </button>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {filteredJobs.map(({ job, matchPercent, matchedSkills, missingSkills, reasons, salary, dailyCost, dailyMinutes, isCommuteEstimate, hasOverride }) => {
            const isApproved = approvedJobIds.includes(job.id);
            const isDayOpen = expandedDayJobId === job.id;
            const isCommuteOpen = expandedCommuteJobId === job.id;

            return (
              <article
                key={job.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 sm:p-6"
              >
                <div className="space-y-4">
                  {/* Top Metadata + Match % */}
                  <div className="flex items-start justify-between gap-4">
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
                      <h2 className="font-display text-lg font-bold leading-snug text-navy-900">
                        {job.title}
                      </h2>
                      <p className="text-xs text-slate-600">{job.shiftType}</p>
                    </div>

                    <div className="shrink-0 text-left">
                      <p dir="ltr" className="font-display text-2xl font-bold text-navy-900 tabular-nums">
                        {matchPercent}%
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                        نسبة التطابق
                      </p>
                    </div>
                  </div>

                  {/* Real Salary Strip */}
                  <div className="grid grid-cols-2 gap-4 border-y border-slate-100 py-3.5 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        الراتب الحقيقي{' '}
                        <span className="text-[11px] text-slate-500">
                          ({isCommuteEstimate ? 'تقدير مبدئي' : 'مخصّص'})
                        </span>
                      </p>
                      <p className="font-display mt-0.5 text-lg font-bold text-navy-900 tabular-nums">
                        {formatEgp(salary.realSalaryEgp)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">
                        الراتب المعلن / {isCommuteEstimate ? 'مواصلات تقديرية' : 'المواصلات'}
                      </p>
                      <p className="mt-1 text-xs font-medium text-slate-700 tabular-nums">
                        {formatEgp(salary.nominalSalaryEgp)}
                        <span className="mx-1 text-slate-400">−</span>
                        {formatEgp(salary.monthlyCommuteCostEgp)}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-xs text-slate-500">وقت الطريق</p>
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-700 tabular-nums">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        {salary.dailyCommuteMinutes === 0
                          ? 'عن بُعد (0 دقيقة)'
                          : `${salary.dailyCommuteMinutes} د/يوم · ${salary.monthlyCommuteHours} س/شهر`}
                      </p>
                    </div>
                  </div>

                  {/* Reply Promise */}
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <MessageSquareReply className="h-4 w-4 shrink-0 text-navy-700" />
                    <span>
                      وعد الرد خلال{' '}
                      <strong className="font-semibold text-navy-900 tabular-nums">
                        {formatDaysCount(job.replyPromiseDays)}
                      </strong>
                      <span aria-hidden="true"> · </span>
                      معدل رد الشركة:{' '}
                      <strong dir="ltr" className="inline-block font-semibold text-navy-900 tabular-nums">
                        {job.replyRatePercent}%
                      </strong>
                    </span>
                  </div>

                  {/* Matched & Missing Skills */}
                  <div className="grid gap-3 text-xs sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <p className="font-semibold text-emerald-800">
                        مهارات متوفرة لديك ({matchedSkills.length})
                      </p>
                      {matchedSkills.length === 0 ? (
                        <p className="text-slate-500">لا يوجد تطابق بعد</p>
                      ) : (
                        <ul className="space-y-1 text-slate-700">
                          {matchedSkills.map((skill) => (
                            <li key={skill} className="flex items-center gap-1.5">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                              <span>{skill}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-semibold text-accent-ink">
                        مهارات ناقصة ({missingSkills.length})
                      </p>
                      {missingSkills.length === 0 ? (
                        <p className="text-emerald-800">تستوفي جميع المهارات المطلوبة</p>
                      ) : (
                        <ul className="space-y-1 text-slate-700">
                          {missingSkills.map((skill) => (
                            <li key={skill} className="flex items-center gap-1.5">
                              <CircleDashed className="h-3.5 w-3.5 shrink-0 text-accent" />
                              <span>{skill}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Deterministic Reasons */}
                  <div className="space-y-1 rounded-xl bg-slate-50/80 p-3.5 text-xs text-slate-700">
                    {reasons.map((reason) => (
                      <p key={reason}>{reason}</p>
                    ))}
                  </div>

                  {/* Expandable Disclosures: Real Day + Per-job Commute Override */}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      aria-expanded={isDayOpen}
                      onClick={() => setExpandedDayJobId(isDayOpen ? null : job.id)}
                      className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-navy-800 hover:text-accent-ink"
                    >
                      يوم حقيقي في الوظيفة وأصعب أجزائه
                      {isDayOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      aria-expanded={isCommuteOpen}
                      onClick={() => setExpandedCommuteJobId(isCommuteOpen ? null : job.id)}
                      className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-slate-600 hover:text-navy-900"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      {hasOverride ? 'مواصلات مخصّصة' : 'تعديل مواصلات الوظيفة'}
                    </button>
                  </div>

                  {isDayOpen && (
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm text-slate-700">
                      <p>{job.realDaySummary}</p>
                      <div className="pt-1">
                        <p className="text-xs font-semibold text-navy-900">
                          أصعب أجزاء الوظيفة بصراحة:
                        </p>
                        <ul className="mt-1 space-y-1 text-xs text-slate-600">
                          {job.hardestParts.map((part) => (
                            <li key={part} className="flex items-start gap-2">
                              <span
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                                aria-hidden="true"
                              />
                              <span>{part}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {isCommuteOpen && (
                    <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label
                          htmlFor={`cost-${job.id}`}
                          className="text-xs font-medium text-navy-900"
                        >
                          تكلفة يومية مخصّصة (ج.م)
                        </label>
                        <input
                          id={`cost-${job.id}`}
                          type="number"
                          min={0}
                          max={1000}
                          value={dailyCost}
                          onChange={(e) =>
                            onUpdateJobCommute(job.id, {
                              dailyCostEgp: Math.max(0, Number(e.target.value) || 0),
                              dailyMinutes,
                            })
                          }
                          className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm tabular-nums text-navy-900"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor={`mins-${job.id}`}
                          className="text-xs font-medium text-navy-900"
                        >
                          دقائق المواصلات اليومية
                        </label>
                        <input
                          id={`mins-${job.id}`}
                          type="number"
                          min={0}
                          max={360}
                          value={dailyMinutes}
                          onChange={(e) =>
                            onUpdateJobCommute(job.id, {
                              dailyCostEgp: dailyCost,
                              dailyMinutes: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm tabular-nums text-navy-900"
                        />
                      </div>
                      {hasOverride && (
                        <button
                          type="button"
                          onClick={() => onUpdateJobCommute(job.id, null)}
                          className="justify-self-start text-xs font-medium text-navy-800 underline underline-offset-4 sm:col-span-2"
                        >
                          العودة لحساب المواصلات العام
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Button: Explicit Candidate Privacy Approval */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onToggleApproveJob(job.id)}
                    className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors duration-100 ${
                      isApproved
                        ? 'border border-emerald-700 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                        : 'bg-navy-900 text-white hover:bg-navy-800'
                    }`}
                  >
                    {isApproved ? (
                      <>
                        <EyeOff className="h-4 w-4" />
                        تمت الموافقة وإظهار بياناتك — إلغاء
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4" />
                        أبدِ اهتمامك ووافق على إظهار بياناتك
                      </>
                    )}
                  </button>
                  {(() => {
                    const app = applications.find((item) => item.jobId === job.id);
                    if (!app) return null;
                    return (
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                        <span>
                          حالة الطلب:{' '}
                          <strong className="font-semibold text-navy-900">
                            {APPLICATION_STATUS_LABELS[app.status]}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate('applications')}
                          className="font-semibold text-navy-800 underline underline-offset-4 hover:text-accent-ink"
                        >
                          عرض تتبّع الطلب
                        </button>
                      </div>
                    );
                  })()}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
