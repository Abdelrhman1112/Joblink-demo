import type {
  ApplicationRecord,
  ApplicationStatus,
  RejectionReason,
  SeekerTab,
} from '../types';

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  sent: 'تم الإرسال',
  viewed: 'تمت المشاهدة',
  shortlisted: 'في القائمة القصيرة',
  accepted: 'مقبول',
  rejected: 'مرفوض',
};

export const APPLICATION_STATUS_ORDER: ApplicationStatus[] = [
  'sent',
  'viewed',
  'shortlisted',
  'accepted',
  'rejected',
];

export const REJECTION_REASON_LABELS: Record<RejectionReason, string> = {
  missing_skill: 'مهارة ناقصة',
  location: 'الموقع الجغرافي',
  salary: 'الراتب',
  other: 'سبب آخر',
};

export const REJECTION_REASON_OPTIONS: Array<{ value: RejectionReason; label: string }> = [
  { value: 'missing_skill', label: REJECTION_REASON_LABELS.missing_skill },
  { value: 'location', label: REJECTION_REASON_LABELS.location },
  { value: 'salary', label: REJECTION_REASON_LABELS.salary },
  { value: 'other', label: REJECTION_REASON_LABELS.other },
];

export interface SuggestedNextStep {
  title: string;
  description: string;
  actionLabel?: string;
  targetTab?: SeekerTab;
}

function makeEventId(status: ApplicationStatus): string {
  return `evt-${status}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Creates a new application record with initial "Sent" status and timestamped timeline entry.
 */
export function createApplicationRecord(
  jobId: string,
  nowIso = new Date().toISOString()
): ApplicationRecord {
  return {
    id: `app-${jobId}-${Date.now()}`,
    jobId,
    status: 'sent',
    createdAt: nowIso,
    updatedAt: nowIso,
    timeline: [
      {
        id: makeEventId('sent'),
        status: 'sent',
        at: nowIso,
        actor: 'seeker',
        note: 'أُرسل طلبك بنجاح إلى الشركة بعد موافقتك على إظهار بياناتك.',
      },
    ],
  };
}

/**
 * Automatically transitions a "Sent" application to "Viewed" when the company opens the profile.
 * Never downgrades applications already in Shortlisted, Accepted, or Rejected.
 */
export function markApplicationViewed(
  record: ApplicationRecord,
  nowIso = new Date().toISOString()
): ApplicationRecord {
  if (record.status !== 'sent') {
    return record;
  }

  return {
    ...record,
    status: 'viewed',
    updatedAt: nowIso,
    timeline: [
      ...record.timeline,
      {
        id: makeEventId('viewed'),
        status: 'viewed',
        at: nowIso,
        actor: 'company',
        note: 'فتحت الشركة ملفك — تم تحديث الحالة تلقائياً إلى «تمت المشاهدة».',
      },
    ],
  };
}

export type UpdateStatusResult =
  | { ok: true; record: ApplicationRecord }
  | { ok: false; error: string };

/**
 * Updates an application status from the company side.
 * Enforces that choosing "rejected" MUST include a valid rejection reason.
 */
export function updateApplicationStatus(
  record: ApplicationRecord,
  params: {
    status: ApplicationStatus;
    rejectionReason?: RejectionReason;
    rejectionNote?: string;
  },
  nowIso = new Date().toISOString()
): UpdateStatusResult {
  const { status, rejectionReason, rejectionNote } = params;
  const cleanNote = rejectionNote?.trim() || undefined;

  if (status === 'rejected') {
    if (!rejectionReason || !(rejectionReason in REJECTION_REASON_LABELS)) {
      return {
        ok: false,
        error: 'يجب اختيار سبب الرفض قبل حفظ الحالة.',
      };
    }

    return {
      ok: true,
      record: {
        ...record,
        status: 'rejected',
        updatedAt: nowIso,
        rejectionReason,
        rejectionNote: cleanNote,
        timeline: [
          ...record.timeline,
          {
            id: makeEventId('rejected'),
            status: 'rejected',
            at: nowIso,
            actor: 'company',
            reason: rejectionReason,
            note: cleanNote,
          },
        ],
      },
    };
  }

  const defaultNoteMap: Record<Exclude<ApplicationStatus, 'rejected'>, string> = {
    sent: 'أُعيدت الحالة إلى تم الإرسال.',
    viewed: 'تم فتح ومراجعة ملف المرشح.',
    shortlisted: 'أُضيف ملفك إلى القائمة القصيرة للمراجعة النهائية.',
    accepted: 'تم قبول طلبك — ستتواصل معك الشركة لتحديد الخطوات القادمة.',
  };

  return {
    ok: true,
    record: {
      ...record,
      status,
      updatedAt: nowIso,
      rejectionReason: undefined,
      rejectionNote: undefined,
      timeline: [
        ...record.timeline,
        {
          id: makeEventId(status),
          status,
          at: nowIso,
          actor: 'company',
          note: cleanNote || defaultNoteMap[status],
        },
      ],
    },
  };
}

/**
 * Returns a deterministic, helpful Arabic next step based on status and rejection reason.
 */
export function getSuggestedNextStep(
  record: ApplicationRecord,
  missingSkills: string[] = []
): SuggestedNextStep {
  if (record.status === 'sent') {
    return {
      title: 'في انتظار فتح الملف',
      description: 'تلتزم الشركة بوعد الرد خلال 7 أيام. يمكنك في الأثناء تقوية جواز مهاراتك بالمهمة العملية.',
      actionLabel: 'أكمل المهمة العملية',
      targetTab: 'task',
    };
  }

  if (record.status === 'viewed') {
    return {
      title: 'الشركة اطّلعت على ملفك',
      description: 'ملفك قيد المراجعة الآن. تصفّح الوظائف الأخرى القريبة من مهاراتك لتزيد فرصك.',
      actionLabel: 'تصفّح الوظائف المناسبة',
      targetTab: 'jobs',
    };
  }

  if (record.status === 'shortlisted') {
    return {
      title: 'استعد لمقابلة العمل',
      description: 'أنت ضمن القائمة القصيرة للشركة. راجع «يوم حقيقي في الوظيفة» ومهاراتك الموثّقة في جوازك.',
      actionLabel: 'راجع جواز المهارات',
      targetTab: 'passport',
    };
  }

  if (record.status === 'accepted') {
    return {
      title: 'تهانينا — راجع تفاصيل العرض',
      description: 'احسب الراتب الحقيقي بعد المواصلات ومواعيد الشفت وتأكد من كل التفاصيل قبل التوقيع.',
      actionLabel: 'راجع الراتب الحقيقي',
      targetTab: 'jobs',
    };
  }

  // Rejected — tailor next step strictly to the chosen rejection reason
  switch (record.rejectionReason) {
    case 'missing_skill':
      return {
        title: 'سدّ الفجوة المهارية',
        description:
          missingSkills.length > 0
            ? `ركّز على تعلّم: ${missingSkills.slice(0, 2).join('، ')}، أو راجع ميزة «مهارة واحدة تفصلك» لترى أسرع مهارة تفتح لك وظائف أكثر.`
            : 'أضف أو وثّق مهارة عملية إضافية في جواز مهاراتك ثم أعد المطابقة.',
        actionLabel: 'اكتشف مهارة واحدة تفصلك',
        targetTab: 'jobs',
      };
    case 'location':
      return {
        title: 'جرّب وظائف هجينة أو عن بُعد',
        description: 'الموقع كان عائقاً لهذه الوظيفة. صفِّ قائمة الوظائف على «هجين / عن بُعد» أو عدّل تكلفة المواصلات.',
        actionLabel: 'عرض وظائف هجينة وعن بُعد',
        targetTab: 'jobs',
      };
    case 'salary':
      return {
        title: 'قارن بالراتب الحقيقي',
        description: 'رتّب الوظائف حسب «أعلى راتب حقيقي» بعد خصم المواصلات لإيجاد فرص تناسب توقعاتك.',
        actionLabel: 'قارن الرواتب الحقيقية',
        targetTab: 'jobs',
      };
    default:
      return {
        title: 'استمر في المحاولة بذكاء',
        description: 'يمكنك مراجعة الوظائف الأخرى عالية التطابق أو تحسين تقييم المهمة العملية لزيادة فرص قبولك.',
        actionLabel: 'استكشف وظائف أخرى',
        targetTab: 'jobs',
      };
  }
}

export function formatArabicDateTime(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  } catch {
    return iso;
  }
}
