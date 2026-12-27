import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createApplicationRecord,
  getSuggestedNextStep,
  markApplicationViewed,
  updateApplicationStatus,
} from './applications';

test('createApplicationRecord starts with Sent status and single timeline event', () => {
  const rec = createApplicationRecord('job-01', '2026-12-26T10:00:00.000Z');
  assert.equal(rec.status, 'sent');
  assert.equal(rec.timeline.length, 1);
  assert.equal(rec.timeline[0].status, 'sent');
  assert.equal(rec.timeline[0].at, '2026-12-26T10:00:00.000Z');
});

test('markApplicationViewed transitions Sent to Viewed automatically and never downgrades later statuses', () => {
  const sent = createApplicationRecord('job-01', '2026-12-26T10:00:00.000Z');
  const viewed = markApplicationViewed(sent, '2026-12-26T11:00:00.000Z');
  assert.equal(viewed.status, 'viewed');
  assert.equal(viewed.timeline.length, 2);

  // Calling viewed again should be idempotent
  const viewedAgain = markApplicationViewed(viewed, '2026-12-26T11:05:00.000Z');
  assert.equal(viewedAgain.timeline.length, 2);

  // Shortlisted must never revert to viewed
  const shortlistedRes = updateApplicationStatus(
    viewed,
    { status: 'shortlisted' },
    '2026-12-26T12:00:00.000Z'
  );
  assert.equal(shortlistedRes.ok, true);
  if (!shortlistedRes.ok) return;
  const openedAfterShortlist = markApplicationViewed(
    shortlistedRes.record,
    '2026-12-26T13:00:00.000Z'
  );
  assert.equal(openedAfterShortlist.status, 'shortlisted');
  assert.equal(openedAfterShortlist.timeline.length, 3);
});

test('updateApplicationStatus requires a reason when rejecting and records optional note', () => {
  const sent = createApplicationRecord('job-02', '2026-12-26T10:00:00.000Z');

  const invalid = updateApplicationStatus(sent, { status: 'rejected' });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.ok(invalid.error.includes('سبب الرفض'));
  }

  const valid = updateApplicationStatus(
    sent,
    {
      status: 'rejected',
      rejectionReason: 'missing_skill',
      rejectionNote: 'نحتاج خبرة بسيطة في CRM قبل الانضمام.',
    },
    '2026-12-26T14:00:00.000Z'
  );
  assert.equal(valid.ok, true);
  if (!valid.ok) return;
  assert.equal(valid.record.status, 'rejected');
  assert.equal(valid.record.rejectionReason, 'missing_skill');
  assert.equal(valid.record.rejectionNote, 'نحتاج خبرة بسيطة في CRM قبل الانضمام.');
  assert.equal(valid.record.timeline.length, 2);
});

test('getSuggestedNextStep tailors recommendations by status and rejection reason', () => {
  const base = createApplicationRecord('job-03', '2026-12-26T10:00:00.000Z');

  const rejectedSkill = updateApplicationStatus(base, {
    status: 'rejected',
    rejectionReason: 'missing_skill',
  });
  assert.equal(rejectedSkill.ok, true);
  if (rejectedSkill.ok) {
    const step = getSuggestedNextStep(rejectedSkill.record, ['أنظمة إدارة العملاء CRM']);
    assert.ok(step.description.includes('CRM'));
  }

  const rejectedLocation = updateApplicationStatus(base, {
    status: 'rejected',
    rejectionReason: 'location',
  });
  assert.equal(rejectedLocation.ok, true);
  if (rejectedLocation.ok) {
    const step = getSuggestedNextStep(rejectedLocation.record);
    assert.ok(step.description.includes('عن بُعد'));
  }

  const accepted = updateApplicationStatus(base, { status: 'accepted' });
  assert.equal(accepted.ok, true);
  if (accepted.ok) {
    const step = getSuggestedNextStep(accepted.record);
    assert.ok(step.title.includes('تهانينا'));
  }
});
