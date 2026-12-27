import { CUSTOMER_SERVICE_SKILLS } from '../data/skillsCatalog';
import { normalizeSkillKey, resolveCanonicalSkillLabel } from './matching';
import type { ApplicationStatus, CandidateSkill, RejectionReason } from '../types';

export interface CanonicalSkillMapping {
  key: string;
  label: string;
}

/**
 * Fixed allowlist mapping each canonical Arabic skill label to an ASCII key.
 * Only these keys are stored in company-visible application snapshots so zero
 * free text (e.g. CV snippets, notes, or custom labels) can reveal identity.
 */
export const CANONICAL_SKILL_MAPPINGS: CanonicalSkillMapping[] = [
  { key: 'clear_comm', label: 'التواصل الواضح' },
  { key: 'empathy', label: 'التعاطف مع العملاء' },
  { key: 'problem_solving', label: 'حل المشكلات' },
  { key: 'de_escalation', label: 'تهدئة العملاء الغاضبين' },
  { key: 'crm_systems', label: 'أنظمة إدارة العملاء CRM' },
  { key: 'fast_typing', label: 'الكتابة السريعة والدقيقة' },
  { key: 'english', label: 'اللغة الإنجليزية' },
  { key: 'time_management', label: 'إدارة الوقت وتعدد المهام' },
  { key: 'excel_sheets', label: 'برنامج إكسل وجداول البيانات' },
  { key: 'chat_social', label: 'دعم الدردشة والسوشيال ميديا' },
  { key: 'phone_support', label: 'خدمة العملاء الهاتفية' },
  { key: 'sales_retention', label: 'إقناع العملاء والبيع المساعد' },
  { key: 'teamwork_followup', label: 'العمل الجماعي والمتابعة' },
];

export const ALLOWED_SKILL_KEYS = new Set(CANONICAL_SKILL_MAPPINGS.map((m) => m.key));

const LABEL_TO_KEY = new Map<string, string>();
const KEY_TO_LABEL = new Map<string, string>();

for (const mapping of CANONICAL_SKILL_MAPPINGS) {
  LABEL_TO_KEY.set(normalizeSkillKey(mapping.label), mapping.key);
  KEY_TO_LABEL.set(mapping.key, mapping.label);
}

for (const entry of CUSTOMER_SERVICE_SKILLS) {
  const canonicalKey = LABEL_TO_KEY.get(normalizeSkillKey(entry.label));
  if (!canonicalKey) continue;
  for (const alias of entry.aliases) {
    LABEL_TO_KEY.set(normalizeSkillKey(alias), canonicalKey);
  }
}

export function skillLabelToKey(rawLabel: string): string | null {
  const canonical = resolveCanonicalSkillLabel(rawLabel);
  return LABEL_TO_KEY.get(normalizeSkillKey(canonical)) ?? null;
}

export function skillKeyToLabel(key: string): string {
  return KEY_TO_LABEL.get(key) ?? key;
}

/**
 * Extracts deduplicated, allowlisted canonical skill keys only.
 * Any free-text or uncatalogued skill is intentionally excluded from
 * company-visible snapshots to protect applicant privacy.
 */
export function extractCanonicalSkillKeys(skills: Array<string | CandidateSkill>): string[] {
  const keys = new Set<string>();
  for (const item of skills) {
    const label = typeof item === 'string' ? item : item.label;
    const key = skillLabelToKey(label);
    if (key && ALLOWED_SKILL_KEYS.has(key)) {
      keys.add(key);
    }
  }
  return Array.from(keys);
}

export interface CloudSkillMatchResult {
  matchPercent: number;
  matchedSkillKeys: string[];
  missingSkillKeys: string[];
  reasons: string[];
}

export function computeCloudJobMatch(
  candidateSkillKeys: string[],
  requiredSkillKeys: string[]
): CloudSkillMatchResult {
  const cleanRequired = Array.from(new Set(requiredSkillKeys.filter((k) => ALLOWED_SKILL_KEYS.has(k))));
  if (cleanRequired.length === 0) {
    return {
      matchPercent: 0,
      matchedSkillKeys: [],
      missingSkillKeys: [],
      reasons: ['لم تُحدّد مهارات مطلوبة لهذه الوظيفة بعد.'],
    };
  }

  const candidateSet = new Set(candidateSkillKeys.filter((k) => ALLOWED_SKILL_KEYS.has(k)));
  const matchedSkillKeys = cleanRequired.filter((k) => candidateSet.has(k));
  const missingSkillKeys = cleanRequired.filter((k) => !candidateSet.has(k));
  const matchPercent = Math.round((matchedSkillKeys.length / cleanRequired.length) * 100);

  const reasons: string[] = [];
  if (matchedSkillKeys.length === 0) {
    reasons.push('لا يوجد تطابق مع المهارات المعلنة حالياً.');
  } else {
    reasons.push(
      `يتطابق في ${matchedSkillKeys.length} من أصل ${cleanRequired.length} مهارات مطلوبة (${matchedSkillKeys.map(skillKeyToLabel).join('، ')}).`
    );
  }
  if (missingSkillKeys.length > 0) {
    reasons.push(`مهارات ناقصة: ${missingSkillKeys.map(skillKeyToLabel).join('، ')}.`);
  } else {
    reasons.push('يستوفي جميع المهارات المطلوبة للوظيفة.');
  }

  return { matchPercent, matchedSkillKeys, missingSkillKeys, reasons };
}

export interface RankableApplication {
  applicationId: string;
  anonymousCode: string;
  matchPercent: number;
  matchedSkillKeys: string[];
  missingSkillKeys: string[];
  preliminaryScore: number | null;
  completedGigsCount?: number;
  status: ApplicationStatus;
  rejectionReason?: RejectionReason | null;
  identityApproved: boolean;
  createdAtMs: number;
}

export interface RankedShortlistItem extends RankableApplication {
  rank: number;
  reasons: string[];
}

/**
 * Deterministically ranks applicants for a job and caps the shortlist at maxCount (default 5).
 * Ranking order: matchPercent desc, matchedSkillKeys count desc, completedGigsCount desc (tie-breaker only),
 * preliminaryScore desc, earliest application asc.
 */
export function rankTopShortlist(
  applications: RankableApplication[],
  maxCount = 5
): RankedShortlistItem[] {
  const safeCap = Math.max(1, Math.min(5, Math.round(maxCount)));
  const sorted = [...applications]
    .filter((app) => app.status !== 'rejected')
    .sort((a, b) => {
      if (b.matchPercent !== a.matchPercent) return b.matchPercent - a.matchPercent;
      if (b.matchedSkillKeys.length !== a.matchedSkillKeys.length) {
        return b.matchedSkillKeys.length - a.matchedSkillKeys.length;
      }
      const gigsA = a.completedGigsCount ?? 0;
      const gigsB = b.completedGigsCount ?? 0;
      if (gigsB !== gigsA) return gigsB - gigsA;
      const scoreA = a.preliminaryScore ?? -1;
      const scoreB = b.preliminaryScore ?? -1;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return a.createdAtMs - b.createdAtMs;
    });

  return sorted.slice(0, safeCap).map((app, index) => {
    const reasons: string[] = [];
    reasons.push(
      `تطابق ${app.matchPercent}% (${app.matchedSkillKeys.length} من ${app.matchedSkillKeys.length + app.missingSkillKeys.length} مهارات مطلوبة).`
    );
    if (app.matchedSkillKeys.length > 0) {
      reasons.push(`مهارات متوفرة: ${app.matchedSkillKeys.map(skillKeyToLabel).join('، ')}.`);
    }
    if ((app.completedGigsCount ?? 0) > 0) {
      reasons.push(
        `أولوية عند تساوي التطابق: أنجز ${app.completedGigsCount} مهمة مدفوعة قصيرة (بيانات تجريبية).`
      );
    }
    if (app.preliminaryScore !== null) {
      reasons.push(`تقييم مبدئي للمهمة: ${app.preliminaryScore}/100.`);
    }
    if (app.missingSkillKeys.length > 0) {
      reasons.push(`ينقصه: ${app.missingSkillKeys.map(skillKeyToLabel).join('، ')}.`);
    }
    return {
      ...app,
      rank: index + 1,
      reasons,
    };
  });
}

export interface SanitizedIdentityContact {
  sharePhone: boolean;
  phone: string | null;
  shareEmail: boolean;
  email: string | null;
}

/**
 * Guarantees phone/email are never included in identityShares unless the seeker
 * explicitly opted in via sharePhone/shareEmail.
 */
export function sanitizeIdentityContact(input: {
  sharePhone: boolean;
  phone?: string | null;
  shareEmail: boolean;
  email?: string | null;
}): SanitizedIdentityContact {
  const cleanPhone = (input.phone ?? '').trim();
  const cleanEmail = (input.email ?? '').trim();
  const sharePhone = Boolean(input.sharePhone && cleanPhone.length >= 5);
  const shareEmail = Boolean(input.shareEmail && cleanEmail.length >= 5);
  return {
    sharePhone,
    phone: sharePhone ? cleanPhone.slice(0, 30) : null,
    shareEmail,
    email: shareEmail ? cleanEmail.slice(0, 120) : null,
  };
}
