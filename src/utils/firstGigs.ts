import type { CompletedGigRecord, FirstGig, GigStatus } from '../types';

export const GIG_STATUS_LABELS: Record<GigStatus, string> = {
  open: 'متاحة للتقديم',
  applied: 'تم التقديم',
  submitted: 'تم التسليم للمراجعة',
  completed: 'مكتملة ومضافة للجواز',
};

export interface NewGigInput {
  title: string;
  companyName: string;
  field?: string;
  scope: string;
  deadline: string;
  payEgp: number;
  relatedSkills?: string[];
}

export type GigActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/**
 * Validates and creates a short paid First Gig task posted by a company.
 */
export function createFirstGig(
  input: NewGigInput,
  nowIso = new Date().toISOString()
): GigActionResult<FirstGig> {
  const title = input.title.trim();
  const companyName = input.companyName.trim();
  const scope = input.scope.trim();
  const deadline = input.deadline.trim();
  const pay = Math.round(Number(input.payEgp));

  if (title.length < 5) {
    return { ok: false, error: 'عنوان المهمة يجب أن لا يقل عن 5 أحرف.' };
  }
  if (companyName.length < 2) {
    return { ok: false, error: 'يرجى كتابة اسم الشركة.' };
  }
  if (scope.length < 15) {
    return { ok: false, error: 'يرجى توضيح نطاق العمل المطلوب (15 حرفاً على الأقل).' };
  }
  if (deadline.length < 2) {
    return { ok: false, error: 'يرجى تحديد الموعد النهائي للتسليم.' };
  }
  if (!Number.isFinite(pay) || pay < 50) {
    return { ok: false, error: 'يرجى إدخال مقابل مادي واضح لا يقل عن 50 ج.م.' };
  }

  const relatedSkills = (input.relatedSkills ?? [])
    .map((skill) => skill.trim())
    .filter(Boolean)
    .slice(0, 5);

  const gig: FirstGig = {
    id: `gig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    companyName,
    field: input.field?.trim() || 'خدمة عملاء',
    scope,
    deadline,
    payEgp: pay,
    relatedSkills,
    status: 'open',
    isDemo: true,
    appliedAt: undefined,
    submittedAt: undefined,
    completedAt: undefined,
    companyCompletionNote: undefined,
    seekerSubmissionNote: undefined,
  };

  void nowIso;
  return { ok: true, data: gig };
}

/**
 * Transitions an open gig to "applied".
 */
export function applyToGig(
  gig: FirstGig,
  nowIso = new Date().toISOString()
): FirstGig {
  if (gig.status !== 'open') return gig;
  return {
    ...gig,
    status: 'applied',
    appliedAt: nowIso,
  };
}

/**
 * Submits completed work summary/link from the seeker side.
 */
export function submitGigWork(
  gig: FirstGig,
  submissionNote: string,
  nowIso = new Date().toISOString()
): GigActionResult<FirstGig> {
  if (gig.status === 'completed') {
    return { ok: false, error: 'هذه المهمة مكتملة ومعتمدة بالفعل.' };
  }
  const cleanNote = submissionNote.trim();
  if (cleanNote.length < 10) {
    return { ok: false, error: 'اكتب ملخصاً قصيراً لما أنجزته أو رابط التسليم (10 أحرف على الأقل).' };
  }
  return {
    ok: true,
    data: {
      ...gig,
      status: 'submitted',
      appliedAt: gig.appliedAt || nowIso,
      submittedAt: nowIso,
      seekerSubmissionNote: cleanNote,
    },
  };
}

/**
 * Company confirms completion of a First Gig and returns an idempotent
 * CompletedGigRecord ready to be added to the seeker's Skills Passport.
 */
export function confirmGigCompletion(
  gig: FirstGig,
  existingCompleted: CompletedGigRecord[],
  completionNote = '',
  nowIso = new Date().toISOString()
): {
  updatedGig: FirstGig;
  completedGigs: CompletedGigRecord[];
  addedToPassport: boolean;
} {
  const cleanNote = completionNote.trim() || undefined;
  const completedAt = gig.completedAt || nowIso;

  const updatedGig: FirstGig = {
    ...gig,
    status: 'completed',
    appliedAt: gig.appliedAt || completedAt,
    completedAt,
    companyCompletionNote: cleanNote ?? gig.companyCompletionNote,
  };

  const alreadyExists = existingCompleted.some((item) => item.gigId === gig.id);
  if (alreadyExists) {
    return {
      updatedGig,
      completedGigs: existingCompleted.map((item) =>
        item.gigId === gig.id
          ? {
              ...item,
              companyCompletionNote: cleanNote ?? item.companyCompletionNote,
            }
          : item
      ),
      addedToPassport: false,
    };
  }

  const record: CompletedGigRecord = {
    id: `cgig-${gig.id}`,
    gigId: gig.id,
    title: gig.title,
    companyName: gig.companyName,
    scope: gig.scope,
    payEgp: gig.payEgp,
    completedAt,
    relatedSkills: gig.relatedSkills,
    companyCompletionNote: cleanNote,
  };

  return {
    updatedGig,
    completedGigs: [record, ...existingCompleted],
    addedToPassport: true,
  };
}
