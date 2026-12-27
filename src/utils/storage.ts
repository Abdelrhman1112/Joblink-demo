import { DEMO_GIGS } from '../data/demoGigs';
import type { SeekerProfileState } from '../types';

const STORAGE_KEY = 'joblink_seeker_state_v1';
const DEMO_PERSONA_STORAGE_KEY = 'joblink_demo_persona_state_v1';

export const DEFAULT_SEEKER_STATE: SeekerProfileState = {
  anonymousCode: 'EG-4029',
  hiddenPersonalInfo: {
    fullName: 'يوسف عبد الرحمن',
    photoStatus: 'صورة شخصية محفوظة محلياً',
    gender: 'ذكر',
    address: 'المعادي الجديدة، القاهرة',
  },
  cvFileName: null,
  cvExtractedPending: [],
  skills: [],
  skillsConfirmed: false,
  latestTaskEvaluation: null,
  commute: {
    dailyCostEgp: 50,
    dailyMinutes: 60,
    workDaysPerMonth: 22,
    useCustomGlobal: false,
  },
  perJobCommuteOverrides: {},
  approvedJobIds: [],
  savedJobIds: [],
  applications: [],
  gigs: DEMO_GIGS,
  completedGigs: [],
};

export function loadSeekerState(): SeekerProfileState {
  if (typeof window === 'undefined') return DEFAULT_SEEKER_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SEEKER_STATE;
    const parsed = JSON.parse(raw) as Partial<SeekerProfileState>;
    return {
      ...DEFAULT_SEEKER_STATE,
      ...parsed,
      hiddenPersonalInfo: {
        ...DEFAULT_SEEKER_STATE.hiddenPersonalInfo,
        ...(parsed.hiddenPersonalInfo ?? {}),
      },
      commute: {
        ...DEFAULT_SEEKER_STATE.commute,
        ...(parsed.commute ?? {}),
      },
      perJobCommuteOverrides: parsed.perJobCommuteOverrides ?? {},
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      cvExtractedPending: Array.isArray(parsed.cvExtractedPending) ? parsed.cvExtractedPending : [],
      approvedJobIds: Array.isArray(parsed.approvedJobIds) ? parsed.approvedJobIds : [],
      savedJobIds: Array.isArray(parsed.savedJobIds) ? parsed.savedJobIds : [],
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      gigs: Array.isArray(parsed.gigs) && parsed.gigs.length > 0 ? parsed.gigs : DEMO_GIGS,
      completedGigs: Array.isArray(parsed.completedGigs) ? parsed.completedGigs : [],
    };
  } catch {
    return DEFAULT_SEEKER_STATE;
  }
}

export function saveSeekerState(state: SeekerProfileState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

export function resetSeekerState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore.
  }
}

/**
 * Creates a separate, fictional demo persona state with applications in
 * different statuses (viewed, shortlisted, accepted, rejected).
 * Strictly local — never written to Firestore.
 */
export function createDemoPersonaState(): SeekerProfileState {
  return {
    anonymousCode: 'DEMO-8042',
    hiddenPersonalInfo: {
      fullName: 'سلمى حسام الدين (شخصية عرض تجريبية)',
      photoStatus: 'صورة تجريبية محفوظة محلياً',
      gender: 'أنثى',
      address: 'مدينة نصر، القاهرة',
    },
    cvFileName: 'سيرة_عرض_تجريبية_سلمى.pdf',
    cvExtractedPending: [],
    skills: [
      {
        id: 'persona-skill-1',
        label: 'التواصل الواضح',
        source: 'task',
        verified: true,
        score: 86,
        evidence: 'سأتابع مع فريق الشحن اليوم وأؤكد لك موعد التوصيل الجديد خلال ساعتين.',
      },
      {
        id: 'persona-skill-2',
        label: 'التعاطف مع العملاء',
        source: 'task',
        verified: true,
        score: 91,
        evidence: 'أعتذر لك بصدق عن تأخير الطلب وأتفهم تماماً انزعاجك.',
      },
      {
        id: 'persona-skill-3',
        label: 'حل المشكلات',
        source: 'task',
        verified: true,
        score: 84,
        evidence: 'يمكننا إعادة التوصيل غداً مجاناً مع قسيمة 100 ج.م أو استرداد المبلغ خلال 3-5 أيام عمل.',
      },
      {
        id: 'persona-skill-4',
        label: 'دعم الدردشة والسوشيال ميديا',
        source: 'cv',
        verified: false,
        evidence: '«الرد على استفسارات العملاء عبر شات صفحة متجر إلكتروني لمدة 6 أشهر»',
      },
      {
        id: 'persona-skill-5',
        label: 'أنظمة إدارة العملاء CRM',
        source: 'cv',
        verified: false,
        evidence: '«تسجيل تذاكر الشكاوى ومتابعتها على Freshdesk»',
      },
    ],
    skillsConfirmed: true,
    latestTaskEvaluation: {
      scenarioId: 'delayed-refund',
      scenarioTitle: 'طلب متأخر وعميل يطلب استرداد المبلغ فوراً',
      responseText:
        'أهلاً بحضرتك، أعتذر لك بصدق عن تأخير الطلب وأتفهم تماماً انزعاجك. راجعت حالة الشحنة الآن وتبين أنها متوقفة لتأكيد العنوان؛ يمكننا إعادة التوصيل غداً مجاناً مع قسيمة 100 ج.م أو إلغاء الطلب واسترداد المبلغ خلال 3–5 أيام عمل حسب اختيارك.',
      evaluatedAt: '2026-12-26T10:30:00.000Z',
      totalScore: 87,
      criteria: [
        {
          key: 'clarity',
          label: 'الوضوح',
          weightPercent: 30,
          score: 86,
          reason: 'الرد منظم ويوضح سبب التأخير والخيارات والمدة الزمنية بدقة.',
          evidenceQuote: 'إعادة التوصيل غداً مجاناً مع قسيمة 100 ج.م أو استرداد المبلغ خلال 3–5 أيام عمل',
        },
        {
          key: 'empathy',
          label: 'التعاطف',
          weightPercent: 35,
          score: 91,
          reason: 'اعتراف هادئ ومهذب بمشاعر العميل بدون أسلوب دفاعي.',
          evidenceQuote: 'أعتذر لك بصدق عن تأخير الطلب وأتفهم تماماً انزعاجك',
        },
        {
          key: 'problemSolving',
          label: 'حل المشكلات',
          weightPercent: 35,
          score: 84,
          reason: 'عرض الحلول المتاحة وفق سياسة الشركة مباشرة.',
          evidenceQuote: 'راجعت حالة الشحنة الآن وتبين أنها متوقفة لتأكيد العنوان',
        },
      ],
      strengths: [
        'التزام كامل بالسياسة المتاحة',
        'وضوح الخيارات والمدة الزمنية',
      ],
      improvementTip: 'اذكر رقم التذكرة أو المرجع لتسهيل المتابعة عند تواصل العميل مرة أخرى.',
      demonstratedSkills: [
        {
          label: 'تهدئة العملاء الغاضبين',
          evidenceQuote: 'أعتذر لك بصدق عن تأخير الطلب وأتفهم تماماً انزعاجك',
        },
      ],
      aiNotice: 'بيانات شخصية عرض تجريبية جاهزة (محلية فقط).',
    },
    commute: {
      dailyCostEgp: 50,
      dailyMinutes: 60,
      workDaysPerMonth: 22,
      useCustomGlobal: false,
    },
    perJobCommuteOverrides: {},
    approvedJobIds: ['job-01', 'job-02', 'job-03', 'job-05'],
    savedJobIds: [],
    applications: [
      {
        id: 'demo-app-1',
        jobId: 'job-01',
        status: 'shortlisted',
        createdAt: '2026-12-23T09:00:00.000Z',
        updatedAt: '2026-12-25T14:20:00.000Z',
        timeline: [
          {
            id: 'demo-evt-1',
            status: 'sent',
            at: '2026-12-23T09:00:00.000Z',
            actor: 'seeker',
            note: 'أُرسل الطلب مع موافقة مشاركة البيانات.',
          },
          {
            id: 'demo-evt-2',
            status: 'viewed',
            at: '2026-12-24T11:00:00.000Z',
            actor: 'company',
            note: 'فتحت الشركة ملفك — تم تحديث الحالة تلقائياً إلى «تمت المشاهدة».',
          },
          {
            id: 'demo-evt-3',
            status: 'shortlisted',
            at: '2026-12-25T14:20:00.000Z',
            actor: 'company',
            note: 'تطابق 100% مع مهارات الدردشة وCRM — أُضيف للقائمة القصيرة.',
          },
        ],
      },
      {
        id: 'demo-app-2',
        jobId: 'job-02',
        status: 'viewed',
        createdAt: '2026-12-24T10:15:00.000Z',
        updatedAt: '2026-12-25T16:00:00.000Z',
        timeline: [
          {
            id: 'demo-evt-4',
            status: 'sent',
            at: '2026-12-24T10:15:00.000Z',
            actor: 'seeker',
            note: 'أُرسل الطلب إلى الشركة.',
          },
          {
            id: 'demo-evt-5',
            status: 'viewed',
            at: '2026-12-25T16:00:00.000Z',
            actor: 'company',
            note: 'اطّلعت الشركة على جواز مهاراتك.',
          },
        ],
      },
      {
        id: 'demo-app-3',
        jobId: 'job-03',
        status: 'accepted',
        createdAt: '2026-12-20T08:30:00.000Z',
        updatedAt: '2026-12-26T10:00:00.000Z',
        timeline: [
          {
            id: 'demo-evt-6',
            status: 'sent',
            at: '2026-12-20T08:30:00.000Z',
            actor: 'seeker',
            note: 'أُرسل الطلب إلى الشركة.',
          },
          {
            id: 'demo-evt-7',
            status: 'viewed',
            at: '2026-12-21T12:00:00.000Z',
            actor: 'company',
            note: 'تمت مراجعة جواز المهارات.',
          },
          {
            id: 'demo-evt-8',
            status: 'shortlisted',
            at: '2026-12-22T15:00:00.000Z',
            actor: 'company',
            note: 'تمت إضافة الملف للقائمة القصيرة.',
          },
          {
            id: 'demo-evt-9',
            status: 'accepted',
            at: '2026-12-26T10:00:00.000Z',
            actor: 'company',
            note: 'مقبول مبدئياً — سيتم التواصل لتأكيد موعد العمل عن بُعد.',
          },
        ],
      },
      {
        id: 'demo-app-4',
        jobId: 'job-05',
        status: 'rejected',
        rejectionReason: 'missing_skill',
        rejectionNote: 'الوظيفة تتطلب كتابة يومية باللغة الإنجليزية بطلاقة.',
        createdAt: '2026-12-22T11:00:00.000Z',
        updatedAt: '2026-12-24T17:45:00.000Z',
        timeline: [
          {
            id: 'demo-evt-10',
            status: 'sent',
            at: '2026-12-22T11:00:00.000Z',
            actor: 'seeker',
            note: 'أُرسل الطلب إلى الشركة.',
          },
          {
            id: 'demo-evt-11',
            status: 'viewed',
            at: '2026-12-23T13:00:00.000Z',
            actor: 'company',
            note: 'تم فتح ملف المرشح.',
          },
          {
            id: 'demo-evt-12',
            status: 'rejected',
            at: '2026-12-24T17:45:00.000Z',
            actor: 'company',
            reason: 'missing_skill',
            note: 'الوظيفة تتطلب كتابة يومية باللغة الإنجليزية بطلاقة.',
          },
        ],
      },
    ],
    gigs: DEMO_GIGS.map((gig, index) =>
      index === 0
        ? {
            ...gig,
            status: 'completed',
            appliedAt: '2026-12-18T10:00:00.000Z',
            submittedAt: '2026-12-19T14:00:00.000Z',
            completedAt: '2026-12-20T16:00:00.000Z',
            seekerSubmissionNote: 'تم تصنيف 30 شكوى وتلخيص أبرز 3 أسباب لتأخير التوصيل.',
            companyCompletionNote: 'ملخص دقيق ومنظم — شكراً على الالتزام بالموعد.',
          }
        : gig
    ),
    completedGigs: [
      {
        id: 'demo-completed-gig-1',
        gigId: 'gig-01',
        title: DEMO_GIGS[0].title,
        companyName: DEMO_GIGS[0].companyName,
        scope: DEMO_GIGS[0].scope,
        payEgp: DEMO_GIGS[0].payEgp,
        completedAt: '2026-12-20T16:00:00.000Z',
        relatedSkills: DEMO_GIGS[0].relatedSkills,
        companyCompletionNote: 'ملخص دقيق ومنظم — شكراً على الالتزام بالموعد.',
      },
    ],
  };
}

export function loadDemoPersonaState(): SeekerProfileState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DEMO_PERSONA_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SeekerProfileState;
  } catch {
    return null;
  }
}

export function saveDemoPersonaState(state: SeekerProfileState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_PERSONA_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore.
  }
}

export function clearDemoPersonaState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DEMO_PERSONA_STORAGE_KEY);
  } catch {
    // Ignore.
  }
}
