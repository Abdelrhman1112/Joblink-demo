import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  computeCloudJobMatch,
  extractCanonicalSkillKeys,
  sanitizeIdentityContact,
} from '../utils/cloudRules';
import type { ApplicationStatus, CandidateSkill, RejectionReason } from '../types';

export type UserRole = 'seeker' | 'company';
export type CompanyVerificationStatus = 'pending' | 'approved' | 'suspended';
export type JobReviewStatus = 'pending_review' | 'published' | 'rejected_by_admin';

export interface UserAccountDoc {
  uid: string;
  role: UserRole;
  displayName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CompanyDoc {
  companyId: string;
  companyName: string;
  companyField: string;
  city: string;
  verificationStatus: CompanyVerificationStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SeekerPrivateDoc {
  seekerId: string;
  fullName: string;
  photoStatus: string;
  gender: string;
  address: string;
  phone?: string | null;
  email?: string | null;
  updatedAt?: Timestamp;
}

export interface CloudJobDoc {
  jobId: string;
  companyId: string;
  companyName: string;
  companyField?: string | null;
  title: string;
  requiredSkillKeys: string[];
  monthlySalaryEgp: number;
  city: string;
  district: string;
  workMode: 'حضوري' | 'هجين' | 'عن بُعد';
  shiftType?: string | null;
  realDaySummary: string;
  hardestParts: string[];
  replyPromiseDays: number;
  status: 'open' | 'closed';
  reviewStatus: JobReviewStatus;
  reviewedBy?: string | null;
  reviewedAt?: Timestamp | null;
  adminNote?: string | null;
  isDemo: false;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CloudApplicationDoc {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  seekerId: string;
  anonymousCode: string;
  appliedSkillKeys: string[];
  matchedSkillKeys: string[];
  missingSkillKeys: string[];
  matchPercent: number;
  preliminaryScore?: number | null;
  status: ApplicationStatus;
  rejectionReason?: RejectionReason | null;
  rejectionNote?: string | null;
  identityApproved: boolean;
  accountDeleted?: boolean;
  replyDueAt?: Timestamp;
  companyRepliedAt?: Timestamp | null;
  acceptedAt?: Timestamp | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CloudEventDoc {
  eventId: string;
  status: ApplicationStatus;
  actor: 'seeker' | 'company';
  reason?: RejectionReason | null;
  note?: string | null;
  actorRedacted?: boolean;
  at?: Timestamp;
}

export interface IdentityShareDoc {
  applicationId: string;
  jobId: string;
  companyId: string;
  seekerId: string;
  fullName: string;
  photoStatus: string;
  gender: string;
  address: string;
  sharePhone: boolean;
  phone?: string | null;
  shareEmail: boolean;
  email?: string | null;
  contactConsentAt?: Timestamp | null;
  approvedAt?: Timestamp;
}

export interface DeletionRequestDoc {
  requestId: string;
  requesterUid: string;
  role: UserRole;
  status: 'pending_admin' | 'completed';
  reason?: string | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LoadedSessionAccount {
  user: User;
  account: UserAccountDoc | null;
  company: CompanyDoc | null;
  isAdmin: boolean;
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function loadSessionAccount(user: User): Promise<LoadedSessionAccount> {
  let account: UserAccountDoc | null = null;
  let company: CompanyDoc | null = null;
  let isAdmin = false;

  try {
    const userSnap = await getDoc(doc(db, 'users', user.uid));
    if (userSnap.exists()) {
      account = userSnap.data() as UserAccountDoc;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    isAdmin = adminSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
  }

  if (account?.role === 'company') {
    try {
      const companySnap = await getDoc(doc(db, 'companies', user.uid));
      if (companySnap.exists()) {
        company = companySnap.data() as CompanyDoc;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `companies/${user.uid}`);
    }
  }

  return { user, account, company, isAdmin };
}

export async function registerUserRole(params: {
  uid: string;
  role: UserRole;
  displayName: string;
  companyField?: string;
  city?: string;
}): Promise<{ account: UserAccountDoc; company: CompanyDoc | null }> {
  const cleanName = params.displayName.trim().slice(0, 100);
  if (cleanName.length < 2) {
    throw new Error('يُرجى إدخال اسم واضح لا يقل عن حرفين.');
  }

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', params.uid);
  const userPayload = {
    uid: params.uid,
    role: params.role,
    displayName: cleanName,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  batch.set(userRef, userPayload);

  let companyDoc: CompanyDoc | null = null;
  if (params.role === 'company') {
    const companyField = (params.companyField || 'خدمة عملاء').trim().slice(0, 80);
    const city = (params.city || 'القاهرة').trim().slice(0, 60);
    const companyRef = doc(db, 'companies', params.uid);
    const companyPayload = {
      companyId: params.uid,
      companyName: cleanName,
      companyField: companyField.length >= 2 ? companyField : 'خدمة عملاء',
      city: city.length >= 2 ? city : 'القاهرة',
      verificationStatus: 'pending' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(companyRef, companyPayload);
    companyDoc = {
      companyId: companyPayload.companyId,
      companyName: companyPayload.companyName,
      companyField: companyPayload.companyField,
      city: companyPayload.city,
      verificationStatus: 'pending',
    };
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }

  return {
    account: { uid: params.uid, role: params.role, displayName: cleanName },
    company: companyDoc,
  };
}

export async function saveSeekerPrivateInfo(params: {
  seekerId: string;
  fullName: string;
  photoStatus: string;
  gender: string;
  address: string;
  phone?: string;
  email?: string;
}): Promise<void> {
  const path = `seekersPrivate/${params.seekerId}`;
  try {
    await setDoc(doc(db, 'seekersPrivate', params.seekerId), {
      seekerId: params.seekerId,
      fullName: params.fullName.trim().slice(0, 100),
      photoStatus: params.photoStatus.trim().slice(0, 120),
      gender: params.gender.trim().slice(0, 40),
      address: params.address.trim().slice(0, 200),
      phone: params.phone?.trim().slice(0, 30) || null,
      email: params.email?.trim().slice(0, 120) || null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadSeekerPrivateInfo(seekerId: string): Promise<SeekerPrivateDoc | null> {
  const path = `seekersPrivate/${seekerId}`;
  try {
    const snap = await getDoc(doc(db, 'seekersPrivate', seekerId));
    return snap.exists() ? (snap.data() as SeekerPrivateDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSeekerSkillKeys(params: {
  seekerId: string;
  anonymousCode: string;
  skills: CandidateSkill[];
  preliminaryScore: number | null;
}): Promise<void> {
  const path = `seekerProfiles/${params.seekerId}`;
  try {
    await setDoc(doc(db, 'seekerProfiles', params.seekerId), {
      seekerId: params.seekerId,
      anonymousCode: params.anonymousCode.trim().slice(0, 24),
      skillKeys: extractCanonicalSkillKeys(params.skills),
      preliminaryScore: params.preliminaryScore,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface JobDraftInput {
  title: string;
  companyField: string;
  requiredSkillKeys: string[];
  monthlySalaryEgp: number;
  city: string;
  district: string;
  workMode: 'حضوري' | 'هجين' | 'عن بُعد';
  shiftType: string;
  realDaySummary: string;
  hardestParts: string[];
}

export async function createCompanyJob(
  company: CompanyDoc,
  draft: JobDraftInput
): Promise<string> {
  const jobId = makeSafeId('job');
  const path = `jobs/${jobId}`;
  try {
    await setDoc(doc(db, 'jobs', jobId), {
      jobId,
      companyId: company.companyId,
      companyName: company.companyName,
      companyField: draft.companyField.trim().slice(0, 80) || company.companyField,
      title: draft.title.trim().slice(0, 120),
      requiredSkillKeys: draft.requiredSkillKeys.slice(0, 13),
      monthlySalaryEgp: Math.max(1000, Math.min(200000, Math.round(draft.monthlySalaryEgp))),
      city: draft.city.trim().slice(0, 60),
      district: draft.district.trim().slice(0, 80),
      workMode: draft.workMode,
      shiftType: draft.shiftType.trim().slice(0, 80) || 'دوام كامل',
      realDaySummary: draft.realDaySummary.trim().slice(0, 1000),
      hardestParts: draft.hardestParts.map((s) => s.trim().slice(0, 200)).filter(Boolean).slice(0, 8),
      replyPromiseDays: 7,
      status: 'open',
      reviewStatus: 'pending_review',
      reviewedBy: null,
      reviewedAt: null,
      adminNote: null,
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return jobId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCompanyJob(
  jobId: string,
  draft: JobDraftInput
): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      title: draft.title.trim().slice(0, 120),
      requiredSkillKeys: draft.requiredSkillKeys.slice(0, 13),
      monthlySalaryEgp: Math.max(1000, Math.min(200000, Math.round(draft.monthlySalaryEgp))),
      city: draft.city.trim().slice(0, 60),
      district: draft.district.trim().slice(0, 80),
      workMode: draft.workMode,
      shiftType: draft.shiftType.trim().slice(0, 80) || 'دوام كامل',
      realDaySummary: draft.realDaySummary.trim().slice(0, 1000),
      hardestParts: draft.hardestParts.map((s) => s.trim().slice(0, 200)).filter(Boolean).slice(0, 8),
      status: 'open',
      reviewStatus: 'pending_review',
      reviewedBy: null,
      reviewedAt: null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function closeCompanyJob(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      status: 'closed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadPublishedJobs(): Promise<CloudJobDoc[]> {
  const path = 'jobs';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'open'),
      where('reviewStatus', '==', 'published'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudJobDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadCompanyJobs(companyId: string): Promise<CloudJobDoc[]> {
  const path = 'jobs';
  try {
    const q = query(
      collection(db, path),
      where('companyId', '==', companyId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudJobDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllJobsForAdmin(): Promise<CloudJobDoc[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudJobDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllCompaniesForAdmin(): Promise<CompanyDoc[]> {
  const path = 'companies';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CompanyDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateCompanyStatus(
  companyId: string,
  status: CompanyVerificationStatus
): Promise<void> {
  const path = `companies/${companyId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId), {
      verificationStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminReviewJob(
  jobId: string,
  adminUid: string,
  reviewStatus: JobReviewStatus,
  adminNote: string
): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      reviewStatus,
      reviewedBy: adminUid,
      reviewedAt: serverTimestamp(),
      adminNote: adminNote.trim().slice(0, 300) || null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function applyToCloudJob(params: {
  seekerId: string;
  anonymousCode: string;
  job: CloudJobDoc;
  skills: CandidateSkill[];
  preliminaryScore: number | null;
  identityConsent: boolean;
  privateInfo?: {
    fullName: string;
    photoStatus: string;
    gender: string;
    address: string;
    sharePhone: boolean;
    phone?: string;
    shareEmail: boolean;
    email?: string;
  };
}): Promise<string> {
  const applicationId = makeSafeId('app');
  const eventId = makeSafeId('evt');
  const appliedSkillKeys = extractCanonicalSkillKeys(params.skills);
  const match = computeCloudJobMatch(appliedSkillKeys, params.job.requiredSkillKeys);
  const replyDueAt = Timestamp.fromMillis(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const batch = writeBatch(db);
  const appRef = doc(db, 'applications', applicationId);
  batch.set(appRef, {
    applicationId,
    jobId: params.job.jobId,
    jobTitle: params.job.title,
    companyId: params.job.companyId,
    companyName: params.job.companyName,
    seekerId: params.seekerId,
    anonymousCode: params.anonymousCode.trim().slice(0, 24),
    appliedSkillKeys,
    matchedSkillKeys: match.matchedSkillKeys,
    missingSkillKeys: match.missingSkillKeys,
    matchPercent: match.matchPercent,
    preliminaryScore: params.preliminaryScore,
    status: 'sent',
    rejectionReason: null,
    rejectionNote: null,
    identityApproved: params.identityConsent,
    accountDeleted: false,
    replyDueAt,
    companyRepliedAt: null,
    acceptedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const eventRef = doc(db, 'applications', applicationId, 'events', eventId);
  batch.set(eventRef, {
    eventId,
    status: 'sent',
    actor: 'seeker',
    reason: null,
    note: null,
    actorRedacted: false,
    at: serverTimestamp(),
  });

  if (params.identityConsent && params.privateInfo) {
    const contact = sanitizeIdentityContact({
      sharePhone: params.privateInfo.sharePhone,
      phone: params.privateInfo.phone,
      shareEmail: params.privateInfo.shareEmail,
      email: params.privateInfo.email,
    });
    const shareRef = doc(db, 'identityShares', applicationId);
    batch.set(shareRef, {
      applicationId,
      jobId: params.job.jobId,
      companyId: params.job.companyId,
      seekerId: params.seekerId,
      fullName: params.privateInfo.fullName.trim().slice(0, 100),
      photoStatus: params.privateInfo.photoStatus.trim().slice(0, 120),
      gender: params.privateInfo.gender.trim().slice(0, 40),
      address: params.privateInfo.address.trim().slice(0, 200),
      sharePhone: contact.sharePhone,
      phone: contact.phone,
      shareEmail: contact.shareEmail,
      email: contact.email,
      contactConsentAt: contact.sharePhone || contact.shareEmail ? serverTimestamp() : null,
      approvedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return applicationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `applications/${applicationId}`);
  }
}

export async function loadSeekerCloudApplications(
  seekerId: string
): Promise<CloudApplicationDoc[]> {
  const path = 'applications';
  try {
    const q = query(
      collection(db, path),
      where('seekerId', '==', seekerId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudApplicationDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadCompanyJobApplications(
  companyId: string,
  jobId: string
): Promise<CloudApplicationDoc[]> {
  const path = 'applications';
  try {
    const q = query(
      collection(db, path),
      where('companyId', '==', companyId),
      where('jobId', '==', jobId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudApplicationDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadApplicationEvents(
  applicationId: string
): Promise<CloudEventDoc[]> {
  const path = `applications/${applicationId}/events`;
  try {
    const q = query(collection(db, 'applications', applicationId, 'events'), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as CloudEventDoc)
      .sort((a, b) => (a.at?.toMillis() ?? 0) - (b.at?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateApplicationStatusCloud(params: {
  application: CloudApplicationDoc;
  nextStatus: ApplicationStatus;
  rejectionReason?: RejectionReason;
  rejectionNote?: string;
}): Promise<void> {
  const { application, nextStatus, rejectionReason, rejectionNote } = params;
  if (nextStatus === 'rejected' && !rejectionReason) {
    throw new Error('يجب اختيار سبب الرفض قبل حفظ الحالة.');
  }

  const eventId = makeSafeId('evt');
  const appRef = doc(db, 'applications', application.applicationId);
  const eventRef = doc(db, 'applications', application.applicationId, 'events', eventId);

  const shouldSetFirstReply = !application.companyRepliedAt && nextStatus !== 'sent';
  const shouldSetAcceptedAt = !application.acceptedAt && nextStatus === 'accepted';
  const cleanNote = rejectionNote?.trim().slice(0, 280) || null;

  const updatePayload: Record<string, unknown> = {
    status: nextStatus,
    rejectionReason: nextStatus === 'rejected' ? rejectionReason : null,
    rejectionNote: cleanNote,
    updatedAt: serverTimestamp(),
  };
  if (shouldSetFirstReply) {
    updatePayload.companyRepliedAt = serverTimestamp();
  }
  if (shouldSetAcceptedAt) {
    updatePayload.acceptedAt = serverTimestamp();
  }

  const batch = writeBatch(db);
  batch.update(appRef, updatePayload);
  batch.set(eventRef, {
    eventId,
    status: nextStatus,
    actor: 'company',
    reason: nextStatus === 'rejected' ? rejectionReason : null,
    note: cleanNote,
    actorRedacted: false,
    at: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${application.applicationId}`);
  }
}

export async function loadIdentityShareForCompany(
  applicationId: string
): Promise<IdentityShareDoc | null> {
  const path = `identityShares/${applicationId}`;
  try {
    const snap = await getDoc(doc(db, 'identityShares', applicationId));
    return snap.exists() ? (snap.data() as IdentityShareDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function toggleIdentityConsentCloud(params: {
  application: CloudApplicationDoc;
  approve: boolean;
  privateInfo?: {
    fullName: string;
    photoStatus: string;
    gender: string;
    address: string;
    sharePhone: boolean;
    phone?: string;
    shareEmail: boolean;
    email?: string;
  };
}): Promise<void> {
  const { application, approve, privateInfo } = params;
  const appRef = doc(db, 'applications', application.applicationId);
  const shareRef = doc(db, 'identityShares', application.applicationId);
  const batch = writeBatch(db);

  batch.update(appRef, {
    identityApproved: approve,
    updatedAt: serverTimestamp(),
  });

  if (approve && privateInfo) {
    const contact = sanitizeIdentityContact({
      sharePhone: privateInfo.sharePhone,
      phone: privateInfo.phone,
      shareEmail: privateInfo.shareEmail,
      email: privateInfo.email,
    });
    batch.set(shareRef, {
      applicationId: application.applicationId,
      jobId: application.jobId,
      companyId: application.companyId,
      seekerId: application.seekerId,
      fullName: privateInfo.fullName.trim().slice(0, 100),
      photoStatus: privateInfo.photoStatus.trim().slice(0, 120),
      gender: privateInfo.gender.trim().slice(0, 40),
      address: privateInfo.address.trim().slice(0, 200),
      sharePhone: contact.sharePhone,
      phone: contact.phone,
      shareEmail: contact.shareEmail,
      email: contact.email,
      contactConsentAt: contact.sharePhone || contact.shareEmail ? serverTimestamp() : null,
      approvedAt: serverTimestamp(),
    });
  } else if (!approve) {
    batch.delete(shareRef);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `identityShares/${application.applicationId}`);
  }
}

export async function submitDeletionRequest(params: {
  uid: string;
  role: UserRole;
  reason?: string;
}): Promise<string> {
  const requestId = makeSafeId('del');
  const path = `deletionRequests/${requestId}`;
  try {
    await setDoc(doc(db, 'deletionRequests', requestId), {
      requestId,
      requesterUid: params.uid,
      role: params.role,
      status: 'pending_admin',
      reason: params.reason?.trim().slice(0, 300) || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return requestId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadDeletionRequestsForAdmin(): Promise<DeletionRequestDoc[]> {
  const path = 'deletionRequests';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DeletionRequestDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadMyDeletionRequests(uid: string): Promise<DeletionRequestDoc[]> {
  const path = 'deletionRequests';
  try {
    const q = query(
      collection(db, path),
      where('requesterUid', '==', uid),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DeletionRequestDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminCompleteDeletionRequest(requestId: string): Promise<void> {
  const path = `deletionRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'deletionRequests', requestId), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOwnPrivateProfile(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'seekersPrivate', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `seekersPrivate/${uid}`);
  }
}
