import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCloudJobMatch,
  extractCanonicalSkillKeys,
  rankTopShortlist,
  sanitizeIdentityContact,
  type RankableApplication,
} from './cloudRules';

test('extractCanonicalSkillKeys drops free-text/uncatalogued skills to protect privacy', () => {
  const keys = extractCanonicalSkillKeys([
    'التواصل الواضح',
    'zendesk',
    'عملت مع أحمد محمد في فرع المعادي هاتف 01012345678',
    'active listening',
  ]);
  assert.deepEqual(keys, ['clear_comm', 'crm_systems', 'empathy']);
});

test('computeCloudJobMatch calculates deterministic match % and Arabic reasons from canonical keys', () => {
  const result = computeCloudJobMatch(
    ['clear_comm', 'empathy'],
    ['clear_comm', 'empathy', 'crm_systems', 'english']
  );
  assert.equal(result.matchPercent, 50);
  assert.deepEqual(result.matchedSkillKeys, ['clear_comm', 'empathy']);
  assert.deepEqual(result.missingSkillKeys, ['crm_systems', 'english']);
  assert.ok(result.reasons.some((r) => r.includes('2 من أصل 4')));
});

test('rankTopShortlist returns at most 5 non-rejected candidates ranked deterministically', () => {
  const apps: RankableApplication[] = [
    { applicationId: 'a1', anonymousCode: 'EG-1', matchPercent: 50, matchedSkillKeys: ['clear_comm'], missingSkillKeys: ['empathy'], preliminaryScore: 70, status: 'sent', identityApproved: false, createdAtMs: 10 },
    { applicationId: 'a2', anonymousCode: 'EG-2', matchPercent: 100, matchedSkillKeys: ['clear_comm', 'empathy'], missingSkillKeys: [], preliminaryScore: 80, status: 'sent', identityApproved: false, createdAtMs: 20 },
    { applicationId: 'a3', anonymousCode: 'EG-3', matchPercent: 100, matchedSkillKeys: ['clear_comm', 'empathy'], missingSkillKeys: [], preliminaryScore: 95, status: 'shortlisted', identityApproved: true, createdAtMs: 30 },
    { applicationId: 'a4', anonymousCode: 'EG-4', matchPercent: 100, matchedSkillKeys: ['clear_comm', 'empathy'], missingSkillKeys: [], preliminaryScore: 99, status: 'rejected', identityApproved: false, createdAtMs: 5 },
    { applicationId: 'a5', anonymousCode: 'EG-5', matchPercent: 75, matchedSkillKeys: ['clear_comm'], missingSkillKeys: ['empathy'], preliminaryScore: 60, status: 'viewed', identityApproved: false, createdAtMs: 15 },
    { applicationId: 'a6', anonymousCode: 'EG-6', matchPercent: 60, matchedSkillKeys: ['clear_comm'], missingSkillKeys: ['empathy'], preliminaryScore: 65, status: 'sent', identityApproved: false, createdAtMs: 25 },
    { applicationId: 'a7', anonymousCode: 'EG-7', matchPercent: 40, matchedSkillKeys: [], missingSkillKeys: ['empathy'], preliminaryScore: null, status: 'sent', identityApproved: false, createdAtMs: 1 },
  ];

  const shortlist = rankTopShortlist(apps, 5);
  assert.equal(shortlist.length, 5);
  assert.deepEqual(
    shortlist.map((s) => s.applicationId),
    ['a3', 'a2', 'a5', 'a6', 'a1']
  );
  assert.equal(shortlist[0].rank, 1);
  assert.ok(shortlist[0].reasons.some((r) => r.includes('تقييم مبدئي للمهمة')));
});

test('rankTopShortlist uses completedGigsCount only as a tie-breaker between equal match scores', () => {
  const apps: RankableApplication[] = [
    { applicationId: 'low-with-gig', anonymousCode: 'EG-10', matchPercent: 60, matchedSkillKeys: ['clear_comm'], missingSkillKeys: ['empathy'], preliminaryScore: 95, completedGigsCount: 3, status: 'sent', identityApproved: false, createdAtMs: 1 },
    { applicationId: 'tied-no-gig', anonymousCode: 'EG-11', matchPercent: 80, matchedSkillKeys: ['clear_comm', 'empathy'], missingSkillKeys: ['english'], preliminaryScore: 95, completedGigsCount: 0, status: 'sent', identityApproved: false, createdAtMs: 2 },
    { applicationId: 'tied-with-gig', anonymousCode: 'EG-12', matchPercent: 80, matchedSkillKeys: ['clear_comm', 'empathy'], missingSkillKeys: ['english'], preliminaryScore: 75, completedGigsCount: 1, status: 'sent', identityApproved: false, createdAtMs: 3 },
  ];

  const shortlist = rankTopShortlist(apps, 5);
  assert.deepEqual(
    shortlist.map((s) => s.applicationId),
    ['tied-with-gig', 'tied-no-gig', 'low-with-gig']
  );
  assert.ok(shortlist[0].reasons.some((r) => r.includes('أولوية عند تساوي التطابق')));
});

test('sanitizeIdentityContact strips phone and email unless explicitly consented', () => {
  const denied = sanitizeIdentityContact({
    sharePhone: false,
    phone: '01000000000',
    shareEmail: false,
    email: 'fake@example.com',
  });
  assert.equal(denied.sharePhone, false);
  assert.equal(denied.phone, null);
  assert.equal(denied.shareEmail, false);
  assert.equal(denied.email, null);

  const partial = sanitizeIdentityContact({
    sharePhone: true,
    phone: '01000000000',
    shareEmail: false,
    email: 'fake@example.com',
  });
  assert.equal(partial.sharePhone, true);
  assert.equal(partial.phone, '01000000000');
  assert.equal(partial.shareEmail, false);
  assert.equal(partial.email, null);
});
