import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  Timestamp,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';

/**
 * Automated Firestore Security Rules Test Suite.
 *
 * Run locally with Java (JRE) installed:
 *   npm i -D @firebase/rules-unit-testing firebase-tools
 *   npx firebase-tools emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */
async function main() {
  const rules = readFileSync('firestore.rules', 'utf8');
  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: 'joblink-rules-test',
    firestore: { rules },
  });

  try {
    const unauth = testEnv.unauthenticatedContext().firestore();
    const unverified = testEnv
      .authenticatedContext('unverified1', { email_verified: false })
      .firestore();
    const seeker = testEnv
      .authenticatedContext('seeker1', { email_verified: true })
      .firestore();
    const companyA = testEnv
      .authenticatedContext('companyA', { email_verified: true })
      .firestore();
    const companyB = testEnv
      .authenticatedContext('companyB', { email_verified: true })
      .firestore();
    const admin = testEnv
      .authenticatedContext('admin1', { email_verified: true })
      .firestore();

    // Seed trusted records bypassing rules.
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const now = Timestamp.now();
      await setDoc(doc(db, 'admins', 'admin1'), { uid: 'admin1', grantedAt: now });
      await setDoc(doc(db, 'users', 'companyA'), { uid: 'companyA', role: 'company', displayName: 'شركة أ', createdAt: now, updatedAt: now });
      await setDoc(doc(db, 'companies', 'companyA'), { companyId: 'companyA', companyName: 'شركة أ', companyField: 'خدمة عملاء', city: 'القاهرة', verificationStatus: 'approved', createdAt: now, updatedAt: now });
      await setDoc(doc(db, 'users', 'companyB'), { uid: 'companyB', role: 'company', displayName: 'شركة ب', createdAt: now, updatedAt: now });
      await setDoc(doc(db, 'companies', 'companyB'), { companyId: 'companyB', companyName: 'شركة ب', companyField: 'خدمة عملاء', city: 'الجيزة', verificationStatus: 'pending', createdAt: now, updatedAt: now });
      await setDoc(doc(db, 'seekersPrivate', 'seeker1'), {
        seekerId: 'seeker1', fullName: 'اسم تجريبي', photoStatus: 'لا توجد', gender: 'ذكر', address: 'عنوان تجريبي', phone: '01000000000', updatedAt: now,
      });
    });

    // 1. Unauthenticated / unverified denied.
    await assertFails(getDoc(doc(unauth, 'users', 'companyA')));
    await assertFails(getDoc(doc(unverified, 'users', 'companyA')));

    // 2. Self-assigning admin role is rejected; admins/{uid} cannot be written by clients.
    await assertFails(setDoc(doc(seeker, 'users', 'seeker1'), {
      uid: 'seeker1', role: 'admin', displayName: 'تجريبي', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }));
    await assertFails(setDoc(doc(admin, 'admins', 'seeker1'), {
      uid: 'seeker1', grantedAt: serverTimestamp(),
    }));

    // 3. Unapproved company cannot post a job or approve itself.
    await assertFails(updateDoc(doc(companyB, 'companies', 'companyB'), {
      verificationStatus: 'approved', updatedAt: serverTimestamp(),
    }));
    await assertFails(setDoc(doc(companyB, 'jobs', 'jobB1'), {
      jobId: 'jobB1', companyId: 'companyB', companyName: 'شركة ب', title: 'موظف دعم عملاء',
      requiredSkillKeys: ['clear_comm'], monthlySalaryEgp: 8000, city: 'الجيزة', district: 'الدقي',
      workMode: 'حضوري', realDaySummary: 'استقبال استفسارات العملاء يومياً وحل الشكاوى.',
      hardestParts: ['ضغط المكالمات'], replyPromiseDays: 7, status: 'open',
      reviewStatus: 'pending_review', isDemo: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }));

    // 4. Approved company cannot publish a job directly (must be pending_review).
    await assertFails(setDoc(doc(companyA, 'jobs', 'jobBad'), {
      jobId: 'jobBad', companyId: 'companyA', companyName: 'شركة أ', title: 'موظف خدمة عملاء',
      requiredSkillKeys: ['clear_comm'], monthlySalaryEgp: 8000, city: 'القاهرة', district: 'المعادي',
      workMode: 'هجين', realDaySummary: 'متابعة رسائل العملاء وحل المشكلات عبر الدردشة.',
      hardestParts: ['تعدد الرسائل'], replyPromiseDays: 7, status: 'open',
      reviewStatus: 'published', isDemo: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }));

    await assertSucceeds(setDoc(doc(companyA, 'jobs', 'jobA1'), {
      jobId: 'jobA1', companyId: 'companyA', companyName: 'شركة أ', title: 'موظف خدمة عملاء',
      requiredSkillKeys: ['clear_comm', 'empathy'], monthlySalaryEgp: 9000, city: 'القاهرة', district: 'المعادي',
      workMode: 'هجين', realDaySummary: 'متابعة رسائل العملاء وحل المشكلات عبر الدردشة والهاتف.',
      hardestParts: ['تعدد الرسائل'], replyPromiseDays: 7, status: 'open',
      reviewStatus: 'pending_review', reviewedBy: null, reviewedAt: null, adminNote: null,
      isDemo: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }));

    // 5. Seeker cannot read pending_review job before admin publishes it.
    await assertFails(getDoc(doc(seeker, 'jobs', 'jobA1')));
    await assertSucceeds(updateDoc(doc(admin, 'jobs', 'jobA1'), {
      reviewStatus: 'published', reviewedBy: 'admin1', reviewedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }));
    await assertSucceeds(getDoc(doc(seeker, 'jobs', 'jobA1')));

    // 6. Company editing a published job while keeping published fails.
    await assertFails(updateDoc(doc(companyA, 'jobs', 'jobA1'), {
      title: 'عنوان معدل بدون مراجعة', updatedAt: serverTimestamp(),
    }));

    // 7. Seeker PII is never readable by companies.
    await assertFails(getDoc(doc(companyA, 'seekersPrivate', 'seeker1')));
    await assertSucceeds(getDoc(doc(seeker, 'seekersPrivate', 'seeker1')));

    // 8. Free-text skill keys rejected in applications; valid canonical batch succeeds.
    const due = Timestamp.fromMillis(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await assertFails(setDoc(doc(seeker, 'applications', 'appBad'), {
      applicationId: 'appBad', jobId: 'jobA1', jobTitle: 'موظف خدمة عملاء',
      companyId: 'companyA', companyName: 'شركة أ', seekerId: 'seeker1', anonymousCode: 'EG-1',
      appliedSkillKeys: ['عملت عند أحمد محمد'], matchedSkillKeys: [], missingSkillKeys: ['clear_comm'],
      matchPercent: 0, status: 'sent', identityApproved: false, replyDueAt: due,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }));

    const applyBatch = writeBatch(seeker);
    applyBatch.set(doc(seeker, 'applications', 'app1'), {
      applicationId: 'app1', jobId: 'jobA1', jobTitle: 'موظف خدمة عملاء',
      companyId: 'companyA', companyName: 'شركة أ', seekerId: 'seeker1', anonymousCode: 'EG-1',
      appliedSkillKeys: ['clear_comm'], matchedSkillKeys: ['clear_comm'], missingSkillKeys: ['empathy'],
      matchPercent: 50, status: 'sent', identityApproved: false, replyDueAt: due,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    applyBatch.set(doc(seeker, 'applications', 'app1', 'events', 'evt1'), {
      eventId: 'evt1', status: 'sent', actor: 'seeker', at: serverTimestamp(),
    });
    await assertSucceeds(applyBatch.commit());

    // 9. Company B cannot read Company A's application; Company A cannot read missing identityShare.
    await assertFails(getDoc(doc(companyB, 'applications', 'app1')));
    await assertSucceeds(getDoc(doc(companyA, 'applications', 'app1')));
    await assertFails(getDoc(doc(companyA, 'identityShares', 'app1')));

    // 10. Append-only event cannot be deleted.
    await assertFails(deleteDoc(doc(seeker, 'applications', 'app1', 'events', 'evt1')));

    // 11. identityShares rejects phone when sharePhone is false.
    const badConsent = writeBatch(seeker);
    badConsent.update(doc(seeker, 'applications', 'app1'), { identityApproved: true, updatedAt: serverTimestamp() });
    badConsent.set(doc(seeker, 'identityShares', 'app1'), {
      applicationId: 'app1', jobId: 'jobA1', companyId: 'companyA', seekerId: 'seeker1',
      fullName: 'اسم تجريبي', photoStatus: 'لا توجد', gender: 'ذكر', address: 'عنوان تجريبي',
      sharePhone: false, phone: '01000000000', shareEmail: false, email: null,
      approvedAt: serverTimestamp(),
    });
    await assertFails(badConsent.commit());

    console.log('All Firestore security rules tests passed.');
  } finally {
    await testEnv.cleanup();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
