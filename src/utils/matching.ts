import { CUSTOMER_SERVICE_SKILLS } from '../data/skillsCatalog';
import type {
  CandidateSkill,
  CommuteSettings,
  CompletedGigRecord,
  DemoJob,
  HiddenPersonalInfo,
  JobMatchResult,
  OneSkillAwayResult,
  RealSalaryBreakdown,
  RubricCriterionResult,
} from '../types';

/**
 * Normalizes Arabic and English text for deterministic skill matching:
 * strips diacritics, unifies alef/yaa/taa marbuta forms, lowercases Latin text,
 * and collapses whitespace/punctuation.
 */
export function normalizeSkillKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ـ]/g, '')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Maps a raw skill string to a canonical customer service label if matched,
 * otherwise returns the trimmed original string so user-entered skills are preserved.
 */
export function resolveCanonicalSkillLabel(raw: string): string {
  const normalized = normalizeSkillKey(raw);
  if (!normalized) return '';

  for (const entry of CUSTOMER_SERVICE_SKILLS) {
    if (normalizeSkillKey(entry.label) === normalized) {
      return entry.label;
    }
    for (const alias of entry.aliases) {
      if (normalizeSkillKey(alias) === normalized) {
        return entry.label;
      }
    }
  }
  return raw.trim();
}

/**
 * Produces a deduplicated set of normalized canonical keys from candidate skills.
 */
export function buildNormalizedSkillSet(skills: Array<string | CandidateSkill>): Set<string> {
  const set = new Set<string>();
  for (const item of skills) {
    const label = typeof item === 'string' ? item : item.label;
    const canonical = resolveCanonicalSkillLabel(label);
    const key = normalizeSkillKey(canonical);
    if (key) {
      set.add(key);
    }
  }
  return set;
}

/**
 * Calculates job match percentage strictly in code from confirmed/verified skills.
 * Never guessed by the AI model.
 */
export function calculateJobMatch(
  candidateSkills: CandidateSkill[],
  job: DemoJob
): JobMatchResult {
  const totalRequired = job.requiredSkills.length;
  if (totalRequired === 0) {
    return {
      job,
      matchPercent: 0,
      matchedSkills: [],
      missingSkills: [],
      reasons: ['لا توجد مهارات محددة لهذه الوظيفة بعد.'],
    };
  }

  const candidateKeySet = buildNormalizedSkillSet(candidateSkills);
  const verifiedKeySet = buildNormalizedSkillSet(
    candidateSkills.filter((skill) => skill.verified)
  );

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  let verifiedMatchedCount = 0;

  for (const requiredSkill of job.requiredSkills) {
    const requiredKey = normalizeSkillKey(resolveCanonicalSkillLabel(requiredSkill));
    if (candidateKeySet.has(requiredKey)) {
      matchedSkills.push(requiredSkill);
      if (verifiedKeySet.has(requiredKey)) {
        verifiedMatchedCount += 1;
      }
    } else {
      missingSkills.push(requiredSkill);
    }
  }

  const matchPercent = Math.round((matchedSkills.length / totalRequired) * 100);
  const reasons: string[] = [];

  if (matchedSkills.length === 0) {
    reasons.push('لم تتطابق مهاراتك المؤكدة مع متطلبات هذه الوظيفة حتى الآن.');
  } else {
    reasons.push(
      `لديك ${matchedSkills.length} من أصل ${totalRequired} مهارات مطلوبة (${matchedSkills.join('، ')}).`
    );
  }

  if (verifiedMatchedCount > 0) {
    reasons.push(
      `من بينها ${verifiedMatchedCount} مهارة موثّقة عملياً في جواز مهاراتك.`
    );
  }

  if (missingSkills.length > 0) {
    reasons.push(
      `للوصول إلى تطابق أعلى، ينقصك: ${missingSkills.join('، ')}.`
    );
  } else {
    reasons.push('تستوفي كل المهارات المطلوبة في هذه الوظيفة.');
  }

  return {
    job,
    matchPercent,
    matchedSkills,
    missingSkills,
    reasons,
  };
}

function hasRelevantCompletedGig(job: DemoJob, completedGigs: CompletedGigRecord[]): boolean {
  if (completedGigs.length === 0) return false;
  const jobSkillKeys = buildNormalizedSkillSet(job.requiredSkills);
  return completedGigs.some((gig) => {
    if (gig.companyName === job.companyName) return true;
    return gig.relatedSkills.some((s) =>
      jobSkillKeys.has(normalizeSkillKey(resolveCanonicalSkillLabel(s)))
    );
  });
}

/**
 * Ranks all jobs deterministically by match % (descending), then completed gig tie-breaker
 * when match % is equal, then reply rate %.
 */
export function matchAndSortJobs(
  candidateSkills: CandidateSkill[],
  jobs: DemoJob[],
  completedGigs: CompletedGigRecord[] = []
): JobMatchResult[] {
  const results = jobs.map((job) => {
    const match = calculateJobMatch(candidateSkills, job);
    const gigTieBreaker = hasRelevantCompletedGig(job, completedGigs);
    if (gigTieBreaker) {
      match.reasons.push(
        'أولوية عند تساوي التطابق: لديك مهمة مدفوعة منجزة مرتبطة بهذه الشركة أو المهارات (بيانات تجريبية).'
      );
    }
    return { match, gigTieBreaker };
  });

  return results
    .sort((a, b) => {
      if (b.match.matchPercent !== a.match.matchPercent) {
        return b.match.matchPercent - a.match.matchPercent;
      }
      if (a.gigTieBreaker !== b.gigTieBreaker) {
        return a.gigTieBreaker ? -1 : 1;
      }
      return b.match.job.replyRatePercent - a.match.job.replyRatePercent;
    })
    .map((item) => item.match);
}

export type CommuteSource = 'job_override' | 'remote' | 'global_override' | 'job_estimate';

export interface ResolvedJobCommute {
  dailyCostEgp: number;
  dailyMinutes: number;
  source: CommuteSource;
  isEstimate: boolean;
}

/**
 * Resolves daily commute cost and minutes for a job:
 * 1. Per-job user override
 * 2. Remote job -> 0
 * 3. Global user override (when commute.useCustomGlobal is true)
 * 4. Job's own estimated round-trip cost and minutes (marked as estimate)
 */
export function resolveJobCommute(params: {
  job: Pick<DemoJob, 'workMode' | 'estimatedRoundTripCostEgp' | 'estimatedRoundTripMinutes'>;
  commute: CommuteSettings;
  perJobOverride?: { dailyCostEgp: number; dailyMinutes: number } | null;
}): ResolvedJobCommute {
  const { job, commute, perJobOverride } = params;
  if (perJobOverride) {
    return {
      dailyCostEgp: Math.max(0, Math.round(perJobOverride.dailyCostEgp)),
      dailyMinutes: Math.max(0, Math.round(perJobOverride.dailyMinutes)),
      source: 'job_override',
      isEstimate: false,
    };
  }
  if (job.workMode === 'عن بُعد') {
    return {
      dailyCostEgp: 0,
      dailyMinutes: 0,
      source: 'remote',
      isEstimate: false,
    };
  }
  if (commute.useCustomGlobal) {
    return {
      dailyCostEgp: Math.max(0, Math.round(commute.dailyCostEgp)),
      dailyMinutes: Math.max(0, Math.round(commute.dailyMinutes)),
      source: 'global_override',
      isEstimate: false,
    };
  }
  return {
    dailyCostEgp: Math.max(0, Math.round(job.estimatedRoundTripCostEgp)),
    dailyMinutes: Math.max(0, Math.round(job.estimatedRoundTripMinutes)),
    source: 'job_estimate',
    isEstimate: true,
  };
}

/**
 * Calculates "Real Salary": monthly nominal salary minus monthly round-trip commute cost,
 * alongside daily commute minutes and monthly hours spent commuting.
 */
export function calculateRealSalary(
  nominalSalaryEgp: number,
  dailyRoundTripCostEgp: number,
  dailyRoundTripMinutes: number,
  workDaysPerMonth = 22
): RealSalaryBreakdown {
  const safeDays = Math.max(1, Math.min(31, Math.round(workDaysPerMonth)));
  const safeCost = Math.max(0, Math.round(dailyRoundTripCostEgp));
  const safeMinutes = Math.max(0, Math.round(dailyRoundTripMinutes));
  const monthlyCommuteCostEgp = safeCost * safeDays;
  const realSalaryEgp = nominalSalaryEgp - monthlyCommuteCostEgp;
  const monthlyCommuteHours = Number(((safeMinutes * safeDays) / 60).toFixed(1));

  return {
    nominalSalaryEgp: Math.round(nominalSalaryEgp),
    monthlyCommuteCostEgp,
    realSalaryEgp: Math.round(realSalaryEgp),
    dailyCommuteMinutes: safeMinutes,
    monthlyCommuteHours,
  };
}

/**
 * Finds "One Skill Away": the single missing skill that unlocks the most jobs
 * (crosses the readiness threshold of >= 80% match or turns a partial match into 100%,
 * breaking ties by average match gain across all jobs).
 */
export function findOneSkillAway(
  candidateSkills: CandidateSkill[],
  jobs: DemoJob[],
  unlockThresholdPercent = 80
): OneSkillAwayResult | null {
  if (jobs.length === 0) return null;

  const baseMatches = jobs.map((job) => calculateJobMatch(candidateSkills, job));
  const candidateMissingPool = new Map<string, string>();

  for (const match of baseMatches) {
    for (const missing of match.missingSkills) {
      const canonical = resolveCanonicalSkillLabel(missing);
      const key = normalizeSkillKey(canonical);
      if (key && !candidateMissingPool.has(key)) {
        candidateMissingPool.set(key, canonical);
      }
    }
  }

  if (candidateMissingPool.size === 0) {
    return null;
  }

  let best: OneSkillAwayResult | null = null;

  for (const [, skillLabel] of candidateMissingPool.entries()) {
    const hypotheticalSkills: CandidateSkill[] = [
      ...candidateSkills,
      {
        id: `hypothetical-${normalizeSkillKey(skillLabel)}`,
        label: skillLabel,
        source: 'manual',
        verified: false,
      },
    ];

    let unlockedCount = 0;
    let newlyPerfectCount = 0;
    let totalGain = 0;
    const affectedJobIds: string[] = [];
    const affectedJobTitles: string[] = [];

    for (let i = 0; i < jobs.length; i += 1) {
      const before = baseMatches[i];
      const after = calculateJobMatch(hypotheticalSkills, jobs[i]);
      const gain = after.matchPercent - before.matchPercent;

      if (gain > 0) {
        totalGain += gain;
        affectedJobIds.push(jobs[i].id);
        affectedJobTitles.push(jobs[i].title);
      }

      if (before.matchPercent < unlockThresholdPercent && after.matchPercent >= unlockThresholdPercent) {
        unlockedCount += 1;
      }

      if (before.matchPercent < 100 && after.matchPercent === 100) {
        newlyPerfectCount += 1;
      }
    }

    const averageMatchGain = Number((totalGain / jobs.length).toFixed(1));
    const candidate: OneSkillAwayResult = {
      skill: skillLabel,
      unlockedCount,
      newlyPerfectCount,
      averageMatchGain,
      affectedJobIds,
      affectedJobTitles,
    };

    if (!best) {
      best = candidate;
      continue;
    }

    const isBetter =
      candidate.unlockedCount > best.unlockedCount ||
      (candidate.unlockedCount === best.unlockedCount &&
        candidate.affectedJobIds.length > best.affectedJobIds.length) ||
      (candidate.unlockedCount === best.unlockedCount &&
        candidate.affectedJobIds.length === best.affectedJobIds.length &&
        candidate.averageMatchGain > best.averageMatchGain);

    if (isBetter) {
      best = candidate;
    }
  }

  return best;
}

export const RUBRIC_WEIGHTS = {
  clarity: 30,
  empathy: 35,
  problemSolving: 35,
} as const;

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Computes the fixed 0-100 practical task score deterministically in code
 * from the three rubric sub-scores: Clarity (30%), Empathy (35%), Problem Solving (35%).
 */
export function computeWeightedTaskScore(
  clarityScore: number,
  empathyScore: number,
  problemSolvingScore: number
): number {
  const clarity = clampScore(clarityScore);
  const empathy = clampScore(empathyScore);
  const problemSolving = clampScore(problemSolvingScore);

  return Math.round(
    (clarity * RUBRIC_WEIGHTS.clarity +
      empathy * RUBRIC_WEIGHTS.empathy +
      problemSolving * RUBRIC_WEIGHTS.problemSolving) /
      100
  );
}

/**
 * Merges practical task verified skills into the candidate's skill list without
 * duplicating existing normalized labels. Core rubric criteria >= 70 are verified.
 */
export function mergeVerifiedTaskSkills(
  existingSkills: CandidateSkill[],
  criteria: RubricCriterionResult[],
  demonstratedSkills: Array<{ label: string; evidenceQuote: string }>
): CandidateSkill[] {
  const updated = existingSkills.map((skill) => ({ ...skill }));
  const indexByKey = new Map<string, number>();

  updated.forEach((skill, idx) => {
    indexByKey.set(normalizeSkillKey(resolveCanonicalSkillLabel(skill.label)), idx);
  });

  const rubricSkillMap: Record<RubricCriterionResult['key'], string> = {
    clarity: 'التواصل الواضح',
    empathy: 'التعاطف مع العملاء',
    problemSolving: 'حل المشكلات',
  };

  for (const criterion of criteria) {
    if (criterion.score < 70) continue;
    const label = rubricSkillMap[criterion.key];
    const key = normalizeSkillKey(label);
    const existingIdx = indexByKey.get(key);
    if (existingIdx !== undefined) {
      updated[existingIdx] = {
        ...updated[existingIdx],
        verified: true,
        score: Math.max(updated[existingIdx].score ?? 0, criterion.score),
        evidence: criterion.evidenceQuote || updated[existingIdx].evidence,
      };
    } else {
      updated.push({
        id: `task-${criterion.key}-${Date.now()}`,
        label,
        source: 'task',
        verified: true,
        score: criterion.score,
        evidence: criterion.evidenceQuote || criterion.reason,
      });
      indexByKey.set(key, updated.length - 1);
    }
  }

  for (const extra of demonstratedSkills) {
    const canonical = resolveCanonicalSkillLabel(extra.label);
    const key = normalizeSkillKey(canonical);
    if (!key) continue;
    const existingIdx = indexByKey.get(key);
    if (existingIdx !== undefined) {
      updated[existingIdx] = {
        ...updated[existingIdx],
        verified: true,
        evidence: extra.evidenceQuote || updated[existingIdx].evidence,
      };
    } else {
      updated.push({
        id: `task-extra-${key}-${Date.now()}`,
        label: canonical,
        source: 'task',
        verified: true,
        evidence: extra.evidenceQuote,
      });
      indexByKey.set(key, updated.length - 1);
    }
  }

  return updated;
}

/**
 * Enforces the privacy-first rule: hides name, photo, gender, and address
 * from employers until the candidate explicitly approves a specific company.
 */
export function getAnonymousPassportProjection(params: {
  anonymousCode: string;
  hiddenPersonalInfo: HiddenPersonalInfo;
  isApprovedByCandidate: boolean;
}) {
  if (params.isApprovedByCandidate) {
    return {
      displayId: params.anonymousCode,
      identityRevealed: true,
      fullName: params.hiddenPersonalInfo.fullName,
      photoStatus: params.hiddenPersonalInfo.photoStatus,
      gender: params.hiddenPersonalInfo.gender,
      address: params.hiddenPersonalInfo.address,
    };
  }

  return {
    displayId: params.anonymousCode,
    identityRevealed: false,
    fullName: 'مخفي حتى موافقتك',
    photoStatus: 'مخفية حتى موافقتك',
    gender: 'مخفي حتى موافقتك',
    address: 'مخفي حتى موافقتك',
  };
}

/**
 * Updates a skill's label only when the skill is NOT verified.
 * Verified skills are immutable in name — a different skill must be added
 * separately as a new unverified skill.
 */
export function updateSkillLabel(
  skills: CandidateSkill[],
  skillId: string,
  nextLabel: string
): CandidateSkill[] {
  const target = skills.find((skill) => skill.id === skillId);
  if (!target || target.verified) {
    return skills;
  }
  return skills.map((skill) =>
    skill.id === skillId ? { ...skill, label: nextLabel } : skill
  );
}

/**
 * Enforces in state logic that verified skills cannot have their names modified.
 * - Any incoming skill matching an existing verified skill's id keeps the verified
 *   skill's original label, verification flag, source, score, and evidence.
 * - If the incoming entry attempted to rename that verified skill to a different label,
 *   the new label is added as a separate unverified manual skill (unless already present).
 */
export function enforceVerifiedSkillImmutability(
  existingSkills: CandidateSkill[],
  nextSkills: CandidateSkill[]
): CandidateSkill[] {
  const verifiedById = new Map<string, CandidateSkill>();
  for (const skill of existingSkills) {
    if (skill.verified) {
      verifiedById.set(skill.id, skill);
    }
  }

  if (verifiedById.size === 0) {
    return nextSkills;
  }

  const result: CandidateSkill[] = [];
  const existingKeys = new Set<string>();
  const pendingNewLabels: string[] = [];

  for (const skill of nextSkills) {
    const originalVerified = verifiedById.get(skill.id);
    if (!originalVerified) {
      result.push(skill);
      const key = normalizeSkillKey(resolveCanonicalSkillLabel(skill.label));
      if (key) existingKeys.add(key);
      continue;
    }

    result.push({ ...originalVerified });
    const origKey = normalizeSkillKey(resolveCanonicalSkillLabel(originalVerified.label));
    if (origKey) existingKeys.add(origKey);

    const attemptedLabel = resolveCanonicalSkillLabel(skill.label);
    const attemptedKey = normalizeSkillKey(attemptedLabel);
    if (attemptedKey && attemptedKey !== origKey) {
      pendingNewLabels.push(attemptedLabel);
    }
  }

  for (let i = 0; i < pendingNewLabels.length; i += 1) {
    const label = pendingNewLabels[i];
    const key = normalizeSkillKey(label);
    if (!key || existingKeys.has(key)) continue;
    existingKeys.add(key);
    result.push({
      id: `manual-${Date.now()}-${i}-${key.slice(0, 12).replace(/\s+/g, '-')}`,
      label,
      source: 'manual',
      verified: false,
      evidence: 'مضافة يدوياً بواسطة الباحث عن عمل',
    });
  }

  return result;
}

