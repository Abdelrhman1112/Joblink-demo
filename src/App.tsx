import { useEffect, useMemo, useState } from 'react';
import { AboutProjectStep } from './components/AboutProjectStep';
import { AccountBar, type WorkspaceMode } from './components/AccountBar';
import { AdminWorkspace } from './components/AdminWorkspace';
import { AppHeader } from './components/AppHeader';
import { ApplicationsStep } from './components/ApplicationsStep';
import { CompanyWorkspace } from './components/CompanyWorkspace';
import { CvUploadStep } from './components/CvUploadStep';
import { FirstGigStep } from './components/FirstGigStep';
import { JobsMatchStep } from './components/JobsMatchStep';
import { PracticalTaskStep } from './components/PracticalTaskStep';
import { SeekerCloudPanel } from './components/SeekerCloudPanel';
import { SkillsPassportStep } from './components/SkillsPassportStep';
import { WelcomeSignInScreen } from './components/WelcomeSignInScreen';
import { DEMO_JOBS } from './data/demoJobs';
import {
  loadSessionAccount,
  registerUserRole,
  signInWithGoogle,
  signOutUser,
  subscribeToAuth,
  type LoadedSessionAccount,
  type UserRole,
} from './services/joblinkDb';
import {
  createApplicationRecord,
  markApplicationViewed,
  updateApplicationStatus,
} from './utils/applications';
import {
  applyToGig,
  confirmGigCompletion,
  createFirstGig,
  submitGigWork,
  type NewGigInput,
} from './utils/firstGigs';
import {
  enforceVerifiedSkillImmutability,
  mergeVerifiedTaskSkills,
} from './utils/matching';
import {
  DEFAULT_SEEKER_STATE,
  clearDemoPersonaState,
  createDemoPersonaState,
  loadDemoPersonaState,
  loadSeekerState,
  resetSeekerState,
  saveDemoPersonaState,
  saveSeekerState,
} from './utils/storage';
import type {
  ApplicationStatus,
  CandidateSkill,
  CommuteSettings,
  RejectionReason,
  SeekerProfileState,
  SeekerTab,
  TaskEvaluationResult,
} from './types';

export default function App() {
  const [userState, setUserState] = useState<SeekerProfileState>(() => loadSeekerState());
  const [demoPersonaState, setDemoPersonaState] = useState<SeekerProfileState | null>(() =>
    loadDemoPersonaState()
  );
  const isDemoPersonaActive = demoPersonaState !== null;
  const state = demoPersonaState ?? userState;

  function setState(updater: React.SetStateAction<SeekerProfileState>) {
    if (demoPersonaState !== null) {
      setDemoPersonaState((prev) => {
        if (!prev) return prev;
        return typeof updater === 'function' ? updater(prev) : updater;
      });
    } else {
      setUserState(updater);
    }
  }

  const [activeTab, setActiveTab] = useState<SeekerTab>('cv');
  const [taskSubTab, setTaskSubTab] = useState<'assessment' | 'gig'>('assessment');
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<LoadedSessionAccount | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('seeker');
  const [enteredDemoWithoutSignIn, setEnteredDemoWithoutSignIn] = useState(false);

  useEffect(() => {
    saveSeekerState(userState);
  }, [userState]);

  useEffect(() => {
    if (demoPersonaState) {
      saveDemoPersonaState(demoPersonaState);
    }
  }, [demoPersonaState]);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      if (!user) {
        setSession(null);
        setWorkspaceMode('seeker');
        setAuthReady(true);
        return;
      }
      setAuthError(null);
      void loadSessionAccount(user)
        .then((loaded) => {
          setSession(loaded);
          if (loaded.account?.role === 'company') {
            setWorkspaceMode('company');
          } else if (loaded.isAdmin) {
            setWorkspaceMode('admin');
          }
        })
        .catch(() => {
          setAuthError('تعذّر قراءة بيانات الحساب من قاعدة البيانات. أعد المحاولة.');
        })
        .finally(() => {
          setAuthReady(true);
        });
    });
    return unsubscribe;
  }, []);

  async function handleSignIn() {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('تعذّر تسجيل الدخول بحساب Google. تأكد من السماح بالنوافذ المنبثقة ثم أعد المحاولة.');
    }
  }

  async function handleSignOut() {
    setAuthError(null);
    try {
      await signOutUser();
      setWorkspaceMode('seeker');
      setEnteredDemoWithoutSignIn(false);
    } catch {
      setAuthError('تعذّر تسجيل الخروج. أعد المحاولة.');
    }
  }

  async function handleRegisterRole(params: {
    role: UserRole;
    displayName: string;
    companyField?: string;
    city?: string;
  }) {
    if (!session) return;
    const result = await registerUserRole({
      uid: session.user.uid,
      ...params,
    });
    setSession((prev) =>
      prev
        ? {
            ...prev,
            account: result.account,
            company: result.company,
          }
        : prev
    );
    setWorkspaceMode(params.role === 'company' ? 'company' : 'seeker');
  }

  const verifiedCount = useMemo(
    () => state.skills.filter((skill) => skill.verified).length,
    [state.skills]
  );

  const approvedJobs = useMemo(
    () => DEMO_JOBS.filter((job) => state.approvedJobIds.includes(job.id)),
    [state.approvedJobIds]
  );

  function handleSelectTab(tab: SeekerTab) {
    setActiveTab(tab);
    window.scrollTo(0, 0);
  }

  function handleSetPendingSkills(fileName: string | null, pending: CandidateSkill[]) {
    setState((prev) => ({
      ...prev,
      cvFileName: fileName,
      cvExtractedPending: enforceVerifiedSkillImmutability(prev.skills, pending),
    }));
  }

  function handleConfirmSkills(skills: CandidateSkill[]) {
    setState((prev) => ({
      ...prev,
      skills: enforceVerifiedSkillImmutability(prev.skills, skills),
      cvExtractedPending: [],
      skillsConfirmed: true,
    }));
  }

  function handleSaveEvaluation(result: TaskEvaluationResult) {
    setState((prev) => {
      const baseSkills =
        prev.skills.length > 0 ? prev.skills : prev.cvExtractedPending;
      const mergedSkills = mergeVerifiedTaskSkills(
        baseSkills,
        result.criteria,
        result.demonstratedSkills
      );
      return {
        ...prev,
        latestTaskEvaluation: result,
        skills: mergedSkills,
        cvExtractedPending: [],
        skillsConfirmed: true,
      };
    });
  }

  function handleUpdateCommute(next: Partial<CommuteSettings>) {
    setState((prev) => ({
      ...prev,
      commute: {
        ...prev.commute,
        ...next,
      },
    }));
  }

  function handleUpdateJobCommute(
    jobId: string,
    override: { dailyCostEgp: number; dailyMinutes: number } | null
  ) {
    setState((prev) => {
      const nextOverrides = { ...prev.perJobCommuteOverrides };
      if (override === null) {
        delete nextOverrides[jobId];
      } else {
        nextOverrides[jobId] = override;
      }
      return {
        ...prev,
        perJobCommuteOverrides: nextOverrides,
      };
    });
  }

  function handleToggleApproveJob(jobId: string) {
    setState((prev) => {
      const exists = prev.approvedJobIds.includes(jobId);
      const nextApproved = exists
        ? prev.approvedJobIds.filter((id) => id !== jobId)
        : [...prev.approvedJobIds, jobId];

      // Automatically start tracking an application as "Sent" on first approval.
      const alreadyTracked = prev.applications.some((app) => app.jobId === jobId);
      const nextApplications =
        !exists && !alreadyTracked
          ? [createApplicationRecord(jobId), ...prev.applications]
          : prev.applications;

      return {
        ...prev,
        approvedJobIds: nextApproved,
        applications: nextApplications,
      };
    });
  }

  function handleCompanyOpenProfile(applicationId: string) {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((app) =>
        app.id === applicationId ? markApplicationViewed(app) : app
      ),
    }));
  }

  function handleCompanyUpdateStatus(
    applicationId: string,
    params: {
      status: ApplicationStatus;
      rejectionReason?: RejectionReason;
      rejectionNote?: string;
    }
  ): { ok: boolean; error?: string } {
    const target = state.applications.find((app) => app.id === applicationId);
    if (!target) {
      return { ok: false, error: 'لم يتم العثور على الطلب.' };
    }

    const result = updateApplicationStatus(target, params);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((app) =>
        app.id === applicationId ? result.record : app
      ),
    }));
    return { ok: true };
  }

  function handleSeedDemoApplication() {
    const demoJob = DEMO_JOBS[0];
    setState((prev) => {
      if (prev.applications.some((app) => app.jobId === demoJob.id)) return prev;
      return {
        ...prev,
        approvedJobIds: prev.approvedJobIds.includes(demoJob.id)
          ? prev.approvedJobIds
          : [...prev.approvedJobIds, demoJob.id],
        applications: [createApplicationRecord(demoJob.id), ...prev.applications],
      };
    });
  }

  function handleCreateGig(input: NewGigInput): { ok: boolean; error?: string } {
    const result = createFirstGig(input);
    if (!result.ok) return { ok: false, error: result.error };
    setState((prev) => ({
      ...prev,
      gigs: [result.data, ...prev.gigs],
    }));
    return { ok: true };
  }

  function handleApplyGig(gigId: string) {
    setState((prev) => ({
      ...prev,
      gigs: prev.gigs.map((gig) => (gig.id === gigId ? applyToGig(gig) : gig)),
    }));
  }

  function handleSubmitGig(gigId: string, note: string): { ok: boolean; error?: string } {
    const target = state.gigs.find((gig) => gig.id === gigId);
    if (!target) return { ok: false, error: 'لم يتم العثور على المهمة.' };
    const result = submitGigWork(target, note);
    if (!result.ok) return { ok: false, error: result.error };
    setState((prev) => ({
      ...prev,
      gigs: prev.gigs.map((gig) => (gig.id === gigId ? result.data : gig)),
    }));
    return { ok: true };
  }

  function handleConfirmGigCompletion(gigId: string, completionNote: string) {
    setState((prev) => {
      const target = prev.gigs.find((gig) => gig.id === gigId);
      if (!target) return prev;
      const { updatedGig, completedGigs } = confirmGigCompletion(
        target,
        prev.completedGigs,
        completionNote
      );
      return {
        ...prev,
        gigs: prev.gigs.map((gig) => (gig.id === gigId ? updatedGig : gig)),
        completedGigs,
      };
    });
  }

  function handleActivateDemoPersona() {
    const fresh = createDemoPersonaState();
    setDemoPersonaState(fresh);
    saveDemoPersonaState(fresh);
    setWorkspaceMode('seeker');
    setActiveTab('applications');
    window.scrollTo(0, 0);
  }

  function handleResetDemoPersona() {
    clearDemoPersonaState();
    setDemoPersonaState(null);
    setActiveTab('cv');
    window.scrollTo(0, 0);
  }

  function handleResetDemo() {
    clearDemoPersonaState();
    setDemoPersonaState(null);
    resetSeekerState();
    setUserState(DEFAULT_SEEKER_STATE);
    setActiveTab('cv');
    window.scrollTo(0, 0);
  }

  const showWelcomeScreen =
    !authReady ||
    (!session && !enteredDemoWithoutSignIn) ||
    (Boolean(session && !session.account) && !enteredDemoWithoutSignIn);

  if (showWelcomeScreen) {
    return (
      <WelcomeSignInScreen
        authReady={authReady}
        session={session}
        authError={authError}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onRegisterRole={handleRegisterRole}
        onEnterDemo={(preferredRole) => {
          setEnteredDemoWithoutSignIn(true);
          setWorkspaceMode(preferredRole === 'company' ? 'company' : 'seeker');
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-[#0F172A]">
      <AppHeader
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setWorkspaceMode('seeker');
          handleSelectTab(tab);
        }}
        skillsCount={state.skills.length}
        verifiedCount={verifiedCount}
        jobsCount={DEMO_JOBS.length}
        applicationsCount={state.applications.length}
      />

      <AccountBar
        authReady={authReady}
        session={session}
        authError={authError}
        workspaceMode={workspaceMode}
        onChangeWorkspace={(mode) => {
          setWorkspaceMode(mode);
          window.scrollTo(0, 0);
        }}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onOpenWelcome={() => setEnteredDemoWithoutSignIn(false)}
        onRegisterRole={handleRegisterRole}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pt-10 md:pb-14">
        {isDemoPersonaActive && (
          <div
            role="status"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-xs text-accent-ink sm:text-sm"
          >
            <p>
              <strong className="font-semibold text-navy-900">
                وضع شخصية العرض الجاهزة نشط (DEMO-8042):
              </strong>{' '}
              حالة محلية منفصلة تتضمن طلبات بحالات متنوعة — لا تُكتب أبداً في Firestore.
            </p>
            <button
              type="button"
              onClick={handleResetDemoPersona}
              className="inline-flex min-h-[36px] shrink-0 items-center rounded-lg border border-navy-900 bg-white px-3.5 text-xs font-semibold text-navy-900 hover:bg-navy-50 whitespace-nowrap"
            >
              إعادة ضبط شخصية العرض
            </button>
          </div>
        )}

        {workspaceMode === 'company' ? (
          <CompanyWorkspace
            company={session?.company ?? null}
            localDemo={{
              applications: state.applications,
              jobs: DEMO_JOBS,
              skills: state.skills,
              anonymousCode: state.anonymousCode,
              hiddenPersonalInfo: state.hiddenPersonalInfo,
              approvedJobIds: state.approvedJobIds,
              latestEvaluation: state.latestTaskEvaluation,
              gigs: state.gigs,
              onCompanyOpenProfile: handleCompanyOpenProfile,
              onCompanyUpdateStatus: handleCompanyUpdateStatus,
              onSeedDemoApplication: handleSeedDemoApplication,
              onCreateGig: handleCreateGig,
              onConfirmCompletion: handleConfirmGigCompletion,
            }}
          />
        ) : workspaceMode === 'admin' && session?.isAdmin ? (
          <AdminWorkspace adminUid={session.user.uid} />
        ) : (
        <>
        {activeTab === 'cv' && (
          <CvUploadStep
            cvFileName={state.cvFileName}
            pendingSkills={state.cvExtractedPending}
            confirmedSkills={state.skills}
            skillsConfirmed={state.skillsConfirmed}
            verifiedCount={verifiedCount}
            isDemoPersonaActive={isDemoPersonaActive}
            onActivateDemoPersona={handleActivateDemoPersona}
            onSetPendingSkills={handleSetPendingSkills}
            onConfirmSkills={handleConfirmSkills}
            onNavigate={handleSelectTab}
          />
        )}

        {activeTab === 'task' && (
          <div className="space-y-6">
            <div
              className="inline-flex items-center gap-1 rounded-xl bg-surface-muted p-1"
              role="tablist"
              aria-label="أنواع المهام العملية"
            >
              <button
                type="button"
                role="tab"
                aria-selected={taskSubTab === 'assessment'}
                onClick={() => setTaskSubTab('assessment')}
                className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                  taskSubTab === 'assessment'
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                المهمة العملية (تقييم)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={taskSubTab === 'gig'}
                onClick={() => setTaskSubTab('gig')}
                className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                  taskSubTab === 'gig'
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                أول مهمة مدفوعة (First Gig)
              </button>
            </div>

            {taskSubTab === 'assessment' ? (
              <PracticalTaskStep
                latestEvaluation={state.latestTaskEvaluation}
                onSaveEvaluation={handleSaveEvaluation}
                onNavigate={handleSelectTab}
              />
            ) : (
              <FirstGigStep
                gigs={state.gigs}
                onApplyGig={handleApplyGig}
                onSubmitGig={handleSubmitGig}
                onNavigate={handleSelectTab}
                onOpenCompanyWorkspace={() => {
                  setWorkspaceMode('company');
                  window.scrollTo(0, 0);
                }}
              />
            )}
          </div>
        )}

        {activeTab === 'passport' && (
          <SkillsPassportStep
            anonymousCode={state.anonymousCode}
            hiddenPersonalInfo={state.hiddenPersonalInfo}
            skills={state.skills}
            skillsConfirmed={state.skillsConfirmed}
            latestEvaluation={state.latestTaskEvaluation}
            completedGigs={state.completedGigs}
            approvedJobs={approvedJobs}
            onRevokeApproval={handleToggleApproveJob}
            onNavigate={handleSelectTab}
            onOpenFirstGigs={() => {
              setTaskSubTab('gig');
              handleSelectTab('task');
            }}
          />
        )}

        {activeTab === 'jobs' && (
          <div className="space-y-8">
            {session?.user && !isDemoPersonaActive && (
              <SeekerCloudPanel
                seekerUid={session.user.uid}
                anonymousCode={state.anonymousCode}
                defaultPrivateInfo={state.hiddenPersonalInfo}
                skills={state.skills}
                preliminaryScore={state.latestTaskEvaluation?.totalScore ?? null}
              />
            )}
            <JobsMatchStep
              skills={state.skills}
              jobs={DEMO_JOBS}
              completedGigs={state.completedGigs}
              commute={state.commute}
              perJobCommuteOverrides={state.perJobCommuteOverrides}
              approvedJobIds={state.approvedJobIds}
              applications={state.applications}
              onUpdateCommute={handleUpdateCommute}
              onUpdateJobCommute={handleUpdateJobCommute}
              onToggleApproveJob={handleToggleApproveJob}
              onNavigate={handleSelectTab}
            />
          </div>
        )}

        {activeTab === 'applications' && (
          <ApplicationsStep
            applications={state.applications}
            jobs={DEMO_JOBS}
            skills={state.skills}
            onSeedDemoApplication={handleSeedDemoApplication}
            onNavigate={handleSelectTab}
            onOpenCompanyWorkspace={() => {
              setWorkspaceMode('company');
              window.scrollTo(0, 0);
            }}
          />
        )}

        {activeTab === 'about' && <AboutProjectStep onNavigate={handleSelectTab} />}
        </>
        )}
      </main>

      <footer className="print:hidden border-t border-slate-200 bg-white pb-20 md:pb-0">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:px-6">
          <p>
            <strong className="font-semibold text-navy-900">JobLink</strong> · مش مهم كتبت إيه، المهم تعرف تعمل إيه · جميع الوظائف والأرقام بيانات تجريبية لمرحلة الباحث عن عمل (خدمة عملاء فقط).
          </p>
          <button
            type="button"
            onClick={handleResetDemo}
            className="shrink-0 whitespace-nowrap font-medium text-navy-800 underline decoration-slate-300 underline-offset-4 hover:text-accent-ink"
          >
            إعادة ضبط التجربة
          </button>
        </div>
      </footer>
    </div>
  );
}
