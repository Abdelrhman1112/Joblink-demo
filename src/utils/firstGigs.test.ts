import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyToGig,
  confirmGigCompletion,
  createFirstGig,
  submitGigWork,
} from './firstGigs';

test('createFirstGig validates required scope, deadline, and pay >= 50', () => {
  const invalidPay = createFirstGig({
    title: 'تصنيف شكاوى عملاء',
    companyName: 'شركة النيل',
    scope: 'تصنيف 20 شكوى وتقديم ملخص قصير',
    deadline: 'خلال يومين',
    payEgp: 20,
  });
  assert.equal(invalidPay.ok, false);

  const invalidScope = createFirstGig({
    title: 'تصنيف شكاوى عملاء',
    companyName: 'شركة النيل',
    scope: 'قصير',
    deadline: 'خلال يومين',
    payEgp: 300,
  });
  assert.equal(invalidScope.ok, false);

  const valid = createFirstGig({
    title: 'كتابة ردود دعم عملاء',
    companyName: 'شركة النيل',
    scope: 'كتابة 5 قوالب رد واضحة ومهذبة للعملاء الغاضبين',
    deadline: 'خلال 3 أيام',
    payEgp: 500,
    relatedSkills: ['التواصل الواضح', 'التعاطف مع العملاء'],
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.status, 'open');
    assert.equal(valid.data.payEgp, 500);
  }
});

test('First Gig transitions cleanly from open to applied to submitted to completed and adds once to Passport', () => {
  const created = createFirstGig({
    title: 'مراجعة تعليقات عملاء',
    companyName: 'سفرة فريش',
    scope: 'مراجعة 15 تعليقاً وصياغة ردود هادئة ومفيدة للعملاء',
    deadline: 'خلال يومين',
    payEgp: 350,
    relatedSkills: ['تهدئة العملاء الغاضبين'],
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const applied = applyToGig(created.data, '2026-12-26T10:00:00.000Z');
  assert.equal(applied.status, 'applied');

  const shortSubmit = submitGigWork(applied, 'تم');
  assert.equal(shortSubmit.ok, false);

  const submitted = submitGigWork(
    applied,
    'تم إعداد الملف وإرفاق الردود المقترحة لجميع التعليقات الـ 15.',
    '2026-12-26T12:00:00.000Z'
  );
  assert.equal(submitted.ok, true);
  if (!submitted.ok) return;
  assert.equal(submitted.data.status, 'submitted');

  const confirmed1 = confirmGigCompletion(
    submitted.data,
    [],
    'عمل منظم ودقيق في الموعد المحدد.',
    '2026-12-26T15:00:00.000Z'
  );
  assert.equal(confirmed1.updatedGig.status, 'completed');
  assert.equal(confirmed1.addedToPassport, true);
  assert.equal(confirmed1.completedGigs.length, 1);
  assert.equal(confirmed1.completedGigs[0].companyCompletionNote, 'عمل منظم ودقيق في الموعد المحدد.');

  // Idempotent second confirmation must not duplicate Passport entry
  const confirmed2 = confirmGigCompletion(
    confirmed1.updatedGig,
    confirmed1.completedGigs,
    'عمل منظم ودقيق في الموعد المحدد.',
    '2026-12-26T16:00:00.000Z'
  );
  assert.equal(confirmed2.addedToPassport, false);
  assert.equal(confirmed2.completedGigs.length, 1);
});
