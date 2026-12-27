import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateJobMatch,
  calculateRealSalary,
  computeWeightedTaskScore,
  enforceVerifiedSkillImmutability,
  findOneSkillAway,
  getAnonymousPassportProjection,
  matchAndSortJobs,
  mergeVerifiedTaskSkills,
  normalizeSkillKey,
  resolveCanonicalSkillLabel,
  resolveJobCommute,
  updateSkillLabel,
} from './matching';
import type { CandidateSkill, DemoJob, RubricCriterionResult } from '../types';

const makeJob = (overrides: Partial<DemoJob>): DemoJob => ({
  id: 'j-test',
  title: 'وظيفة تجريبية',
  companyName: 'شركة تجريبية',
  companyField: 'خدمة عملاء',
  district: 'مدينة نصر',
  city: 'القاهرة',
  workMode: 'حضوري',
  shiftType: 'دوام كامل',
  monthlySalaryEgp: 10000,
  estimatedRoundTripCostEgp: 50,
  estimatedRoundTripMinutes: 60,
  requiredSkills: ['التواصل الواضح', 'حل المشكلات'],
  replyPromiseDays: 7,
  replyRatePercent: 90,
  realDaySummary: 'يوم تجريبي',
  hardestParts: ['ضغط الرسائل'],
  isDemo: true,
  ...overrides,
});

const makeSkill = (label: string, verified = false): CandidateSkill => ({
  id: `s-${label}`,
  label,
  source: verified ? 'task' : 'cv',
  verified,
});

test('normalizeSkillKey unifies Arabic alef, taa marbuta, and whitespace', () => {
  assert.equal(normalizeSkillKey('  إدارة   الوقت '), 'اداره الوقت');
  assert.equal(resolveCanonicalSkillLabel('Zendesk'), 'أنظمة إدارة العملاء CRM');
  assert.equal(resolveCanonicalSkillLabel('active listening'), 'التعاطف مع العملاء');
});

test('calculateJobMatch computes exact code-based percentage, matched and missing skills', () => {
  const job = makeJob({
    requiredSkills: ['التواصل الواضح', 'التعاطف مع العملاء', 'حل المشكلات', 'أنظمة إدارة العملاء CRM'],
  });
  const skills = [makeSkill('التواصل الواضح', true), makeSkill('crm', false)];

  const result = calculateJobMatch(skills, job);
  assert.equal(result.matchPercent, 50);
  assert.deepEqual(result.matchedSkills, ['التواصل الواضح', 'أنظمة إدارة العملاء CRM']);
  assert.deepEqual(result.missingSkills, ['التعاطف مع العملاء', 'حل المشكلات']);
  assert.ok(result.reasons.some((r) => r.includes('1 مهارة موثّقة')));
});

test('calculateRealSalary deducts monthly commute cost and computes monthly commute hours', () => {
  const breakdown = calculateRealSalary(10000, 50, 90, 22);
  assert.equal(breakdown.monthlyCommuteCostEgp, 1100);
  assert.equal(breakdown.realSalaryEgp, 8900);
  assert.equal(breakdown.dailyCommuteMinutes, 90);
  assert.equal(breakdown.monthlyCommuteHours, 33);
});

test('resolveJobCommute defaults to job estimate and lets user edits override it', () => {
  const onsiteJob = makeJob({
    workMode: 'حضوري',
    estimatedRoundTripCostEgp: 80,
    estimatedRoundTripMinutes: 100,
  });
  const remoteJob = makeJob({
    workMode: 'عن بُعد',
    estimatedRoundTripCostEgp: 50,
    estimatedRoundTripMinutes: 60,
  });

  const defaultResolved = resolveJobCommute({
    job: onsiteJob,
    commute: { dailyCostEgp: 50, dailyMinutes: 60, workDaysPerMonth: 22, useCustomGlobal: false },
  });
  assert.equal(defaultResolved.dailyCostEgp, 80);
  assert.equal(defaultResolved.dailyMinutes, 100);
  assert.equal(defaultResolved.source, 'job_estimate');
  assert.equal(defaultResolved.isEstimate, true);

  const remoteResolved = resolveJobCommute({
    job: remoteJob,
    commute: { dailyCostEgp: 50, dailyMinutes: 60, workDaysPerMonth: 22, useCustomGlobal: false },
  });
  assert.equal(remoteResolved.dailyCostEgp, 0);
  assert.equal(remoteResolved.dailyMinutes, 0);
  assert.equal(remoteResolved.source, 'remote');
  assert.equal(remoteResolved.isEstimate, false);

  const globalOverride = resolveJobCommute({
    job: onsiteJob,
    commute: { dailyCostEgp: 45, dailyMinutes: 50, workDaysPerMonth: 22, useCustomGlobal: true },
  });
  assert.equal(globalOverride.dailyCostEgp, 45);
  assert.equal(globalOverride.dailyMinutes, 50);
  assert.equal(globalOverride.source, 'global_override');
  assert.equal(globalOverride.isEstimate, false);

  const perJobOverride = resolveJobCommute({
    job: onsiteJob,
    commute: { dailyCostEgp: 45, dailyMinutes: 50, workDaysPerMonth: 22, useCustomGlobal: true },
    perJobOverride: { dailyCostEgp: 30, dailyMinutes: 35 },
  });
  assert.equal(perJobOverride.dailyCostEgp, 30);
  assert.equal(perJobOverride.dailyMinutes, 35);
  assert.equal(perJobOverride.source, 'job_override');
  assert.equal(perJobOverride.isEstimate, false);
});

test('matchAndSortJobs uses completedGigs only as a tie-breaker between equal match scores', () => {
  const jobNoGig = makeJob({
    id: 'j-no-gig',
    companyName: 'شركة أ',
    requiredSkills: ['التواصل الواضح', 'حل المشكلات'],
    replyRatePercent: 95,
  });
  const jobWithGig = makeJob({
    id: 'j-with-gig',
    companyName: 'شركة ب',
    requiredSkills: ['التواصل الواضح', 'التعاطف مع العملاء'],
    replyRatePercent: 80,
  });
  const jobHigherMatch = makeJob({
    id: 'j-higher',
    companyName: 'شركة ج',
    requiredSkills: ['التواصل الواضح'],
    replyRatePercent: 70,
  });

  const candidateSkills = [makeSkill('التواصل الواضح', true)];
  const completedGigs = [
    {
      id: 'cg-1',
      gigId: 'gig-01',
      title: 'مهمة تجريبية',
      companyName: 'شركة ب',
      scope: 'نطاق',
      payEgp: 300,
      completedAt: '2026-12-20T10:00:00.000Z',
      relatedSkills: ['التعاطف مع العملاء'],
    },
  ];

  const ranked = matchAndSortJobs(candidateSkills, [jobNoGig, jobWithGig, jobHigherMatch], completedGigs);
  assert.deepEqual(
    ranked.map((r) => r.job.id),
    ['j-higher', 'j-with-gig', 'j-no-gig']
  );
  assert.ok(ranked[1].reasons.some((r) => r.includes('أولوية عند تساوي التطابق')));
});

test('findOneSkillAway identifies the single missing skill unlocking the most jobs', () => {
  const jobs: DemoJob[] = [
    makeJob({
      id: 'j1',
      title: 'وظيفة 1',
      requiredSkills: ['التواصل الواضح', 'حل المشكلات', 'أنظمة إدارة العملاء CRM', 'التعاطف مع العملاء', 'اللغة الإنجليزية'],
    }),
    makeJob({
      id: 'j2',
      title: 'وظيفة 2',
      requiredSkills: ['التواصل الواضح', 'حل المشكلات', 'أنظمة إدارة العملاء CRM', 'التعاطف مع العملاء', 'دعم الدردشة والسوشيال ميديا'],
    }),
    makeJob({
      id: 'j3',
      title: 'وظيفة 3',
      requiredSkills: ['التواصل الواضح', 'حل المشكلات', 'أنظمة إدارة العملاء CRM', 'التعاطف مع العملاء', 'برنامج إكسل وجداول البيانات'],
    }),
    makeJob({
      id: 'j4',
      title: 'وظيفة 4',
      requiredSkills: ['التواصل الواضح', 'حل المشكلات', 'أنظمة إدارة العملاء CRM', 'خدمة العملاء الهاتفية'],
    }),
  ];

  // Candidate has 3 skills; adding CRM is already present, wait — give 3 skills missing CRM across all 4
  const skills = [
    makeSkill('التواصل الواضح'),
    makeSkill('حل المشكلات'),
    makeSkill('التعاطف مع العملاء'),
  ];

  const jobsMissingCrm = jobs.map((j) =>
    j.id === 'j4'
      ? { ...j, requiredSkills: ['التواصل الواضح', 'حل المشكلات', 'أنظمة إدارة العملاء CRM', 'التعاطف مع العملاء'] }
      : j
  );

  const oneAway = findOneSkillAway(skills, jobsMissingCrm, 80);
  assert.ok(oneAway !== null);
  assert.equal(oneAway.skill, 'أنظمة إدارة العملاء CRM');
  assert.equal(oneAway.unlockedCount, 4);
  assert.equal(oneAway.newlyPerfectCount, 1);
});

test('computeWeightedTaskScore calculates deterministic 30/35/35 score', () => {
  assert.equal(computeWeightedTaskScore(80, 90, 70), 80);
  assert.equal(computeWeightedTaskScore(120, -10, 100), 65);
});

test('mergeVerifiedTaskSkills verifies criteria scoring >= 70 without duplicates', () => {
  const existing = [makeSkill('التواصل الواضح', false)];
  const criteria: RubricCriterionResult[] = [
    { key: 'clarity', label: 'الوضوح', weightPercent: 30, score: 85, reason: 'واضح', evidenceQuote: 'خطوة 1' },
    { key: 'empathy', label: 'التعاطف', weightPercent: 35, score: 75, reason: 'متعاطف', evidenceQuote: 'أقدر انزعاجك' },
    { key: 'problemSolving', label: 'حل المشكلات', weightPercent: 35, score: 60, reason: 'يحتاج تفصيل', evidenceQuote: '' },
  ];

  const merged = mergeVerifiedTaskSkills(existing, criteria, []);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].label, 'التواصل الواضح');
  assert.equal(merged[0].verified, true);
  assert.equal(merged[0].score, 85);
  assert.equal(merged[1].label, 'التعاطف مع العملاء');
  assert.equal(merged[1].verified, true);
});

test('getAnonymousPassportProjection hides PII until candidate approves', () => {
  const info = {
    fullName: 'أحمد محمد',
    photoStatus: 'صورة شخصية مرفوعة',
    gender: 'ذكر',
    address: 'المعادي، القاهرة',
  };

  const hidden = getAnonymousPassportProjection({
    anonymousCode: 'EG-4029',
    hiddenPersonalInfo: info,
    isApprovedByCandidate: false,
  });
  assert.equal(hidden.identityRevealed, false);
  assert.equal(hidden.fullName, 'مخفي حتى موافقتك');
  assert.equal(hidden.photoStatus, 'مخفية حتى موافقتك');
  assert.equal(hidden.gender, 'مخفي حتى موافقتك');
  assert.equal(hidden.address, 'مخفي حتى موافقتك');

  const revealed = getAnonymousPassportProjection({
    anonymousCode: 'EG-4029',
    hiddenPersonalInfo: info,
    isApprovedByCandidate: true,
  });
  assert.equal(revealed.identityRevealed, true);
  assert.equal(revealed.fullName, 'أحمد محمد');
});

test('updateSkillLabel refuses to edit a verified skill name while allowing unverified edits', () => {
  const verifiedSkill: CandidateSkill = {
    id: 'task-clarity-1',
    label: 'التواصل الواضح',
    source: 'task',
    verified: true,
    score: 88,
    evidence: 'خطوات واضحة',
  };
  const unverifiedSkill: CandidateSkill = {
    id: 'cv-1',
    label: 'تنظيم الوقت',
    source: 'cv',
    verified: false,
  };

  const skills = [verifiedSkill, unverifiedSkill];

  const afterVerifiedEdit = updateSkillLabel(skills, 'task-clarity-1', 'اللغة الإنجليزية');
  assert.equal(afterVerifiedEdit, skills);
  assert.equal(afterVerifiedEdit[0].label, 'التواصل الواضح');
  assert.equal(afterVerifiedEdit[0].verified, true);

  const afterUnverifiedEdit = updateSkillLabel(skills, 'cv-1', 'إدارة الوقت');
  assert.equal(afterUnverifiedEdit[1].label, 'إدارة الوقت');
  assert.equal(afterUnverifiedEdit[0].label, 'التواصل الواضح');
});

test('enforceVerifiedSkillImmutability preserves verified skill name and adds attempted rename as a new unverified skill', () => {
  const existing: CandidateSkill[] = [
    {
      id: 'task-clarity-1',
      label: 'التواصل الواضح',
      source: 'task',
      verified: true,
      score: 90,
      evidence: 'اقتباس موثق',
    },
    {
      id: 'cv-2',
      label: 'إدارة الوقت',
      source: 'cv',
      verified: false,
    },
  ];

  const tampered: CandidateSkill[] = [
    {
      id: 'task-clarity-1',
      label: 'اللغة الإنجليزية',
      source: 'task',
      verified: true,
      score: 99,
      evidence: 'معدل',
    },
    {
      id: 'cv-2',
      label: 'برنامج إكسل وجداول البيانات',
      source: 'cv',
      verified: false,
    },
  ];

  const result = enforceVerifiedSkillImmutability(existing, tampered);
  assert.equal(result.length, 3);
  assert.equal(result[0].id, 'task-clarity-1');
  assert.equal(result[0].label, 'التواصل الواضح');
  assert.equal(result[0].verified, true);
  assert.equal(result[0].score, 90);
  assert.equal(result[0].evidence, 'اقتباس موثق');

  assert.equal(result[1].id, 'cv-2');
  assert.equal(result[1].label, 'برنامج إكسل وجداول البيانات');
  assert.equal(result[1].verified, false);

  assert.equal(result[2].label, 'اللغة الإنجليزية');
  assert.equal(result[2].verified, false);
  assert.equal(result[2].source, 'manual');
  assert.notEqual(result[2].id, 'task-clarity-1');

  // Calling again with a duplicate label already present must not add a duplicate.
  const duplicateAttempt = enforceVerifiedSkillImmutability(existing, [
    {
      id: 'task-clarity-1',
      label: 'برنامج إكسل وجداول البيانات',
      source: 'task',
      verified: true,
    },
    {
      id: 'cv-2',
      label: 'برنامج إكسل وجداول البيانات',
      source: 'cv',
      verified: false,
    },
  ]);
  assert.equal(duplicateAttempt.length, 2);
  assert.equal(duplicateAttempt[0].label, 'التواصل الواضح');
  assert.equal(duplicateAttempt[0].verified, true);
});

