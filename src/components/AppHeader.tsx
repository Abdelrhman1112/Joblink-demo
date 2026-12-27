import { Briefcase, ClipboardList, FileText, IdCard, Info, MessageSquareText } from 'lucide-react';
import type { SeekerTab } from '../types';
import { formatJobsCount } from '../utils/arabic';

interface AppHeaderProps {
  activeTab: SeekerTab;
  onSelectTab: (tab: SeekerTab) => void;
  skillsCount: number;
  verifiedCount: number;
  jobsCount: number;
  applicationsCount: number;
}

const NAV_ITEMS: Array<{ id: SeekerTab; label: string; shortLabel: string; icon: typeof FileText }> = [
  { id: 'cv', label: 'السيرة والمهارات', shortLabel: 'المهارات', icon: FileText },
  { id: 'task', label: 'المهمة العملية', shortLabel: 'المهمة', icon: MessageSquareText },
  { id: 'passport', label: 'جواز المهارات', shortLabel: 'الجواز', icon: IdCard },
  { id: 'jobs', label: 'الوظائف المناسبة', shortLabel: 'الوظائف', icon: Briefcase },
  { id: 'applications', label: 'تتبّع الطلبات', shortLabel: 'الطلبات', icon: ClipboardList },
  { id: 'about', label: 'عن المشروع', shortLabel: 'عن المشروع', icon: Info },
];

export function AppHeader({
  activeTab,
  onSelectTab,
  skillsCount,
  verifiedCount,
  jobsCount,
  applicationsCount,
}: AppHeaderProps) {
  const ctaTarget: SeekerTab =
    skillsCount === 0
      ? 'cv'
      : verifiedCount === 0
        ? 'task'
        : applicationsCount > 0
          ? 'applications'
          : 'jobs';
  const ctaLabel =
    skillsCount === 0
      ? 'ابدأ برفع سيرتك'
      : verifiedCount === 0
        ? 'أكمل المهمة العملية'
        : applicationsCount > 0
          ? 'تتبّع طلباتك'
          : `تصفّح ${formatJobsCount(jobsCount)}`;

  return (
    <>
      {/* Top Bar: 3 zones on desktop, compact 48px bar on mobile (keeps combined sticky height < 15% of 844px) */}
      <header className="print:hidden sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 md:h-16">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('cv')}
            className="font-display shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-navy-900 transition-opacity hover:opacity-80"
            aria-label="JobLink الصفحة الرئيسية"
          >
            <span dir="ltr" className="inline-block">
              Job<span className="text-accent">Link</span>
            </span>
          </button>

          {/* Zone 2: 5 clean single-line text nav links (desktop) */}
          <nav
            className="hidden items-center gap-6 md:flex"
            aria-label="التنقل الرئيسي للباحث عن عمل"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative whitespace-nowrap shrink-0 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-navy-900'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-accent"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => onSelectTab(ctaTarget)}
              className="hidden shrink-0 whitespace-nowrap rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 md:inline-flex"
            >
              {ctaLabel}
            </button>
            <span className="whitespace-nowrap text-xs font-medium text-slate-600 md:hidden">
              نسخة تجريبية · خدمة عملاء
            </span>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar: 64px fixed (48 + 64 = 112px = 13.2% of 844px) */}
      <nav
        className="print:hidden fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
        aria-label="شريط التنقل السفلي"
      >
        <div className="grid h-16 grid-cols-6 items-center px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-lg transition-colors ${
                  isActive
                    ? 'text-navy-900 font-semibold'
                    : 'text-slate-500 hover:text-navy-800'
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${isActive ? 'text-accent' : ''}`}
                  strokeWidth={isActive ? 2.2 : 1.75}
                />
                <span className="whitespace-nowrap text-[10px] leading-none">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
