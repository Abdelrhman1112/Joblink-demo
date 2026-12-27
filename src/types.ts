export type SeekerTab = 'cv' | 'task' | 'passport' | 'jobs' | 'applications' | 'about';

export type ApplicationStatus = 'sent' | 'viewed' | 'shortlisted' | 'accepted' | 'rejected';

export type RejectionReason = 'missing_skill' | 'location' | 'salary' | 'other';

export interface ApplicationEvent {
  id: string;
  status: ApplicationStatus;
  at: string;
  actor: 'seeker' | 'company';
  reason?: RejectionReason;
  note?: string;
}

export interface ApplicationRecord {
  id: string;
  jobId: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
  rejectionReason?: RejectionReason;
  rejectionNote?: string;
  timeline: ApplicationEvent[];
}

export type SkillSource = 'cv' | 'task' | 'manual';

export interface CandidateSkill {
  id: string;
  label: string;
  source: SkillSource;
  verified: boolean;
  /** Direct quote or concise evidence from the CV or practical task reply. */
  evidence?: string;
  /** Criterion score (0-100) if verified by the practical task. */
  score?: number;
}

export interface RubricCriterionResult {
  key: 'clarity' | 'empathy' | 'problemSolving';
  label: string;
  weightPercent: number;
  score: number;
  reason: string;
  evidenceQuote: string;
}

export interface TaskEvaluationResult {
  scenarioId: string;
  scenarioTitle: string;
  responseText: string;
  evaluatedAt: string;
  totalScore: number;
  criteria: RubricCriterionResult[];
  strengths: string[];
  improvementTip: string;
  demonstratedSkills: Array<{
    label: string;
    evidenceQuote: string;
  }>;
  aiNotice: string;
  isSavedExample?: boolean;
}

export interface DemoJob {
  id: string;
  title: string;
  companyName: string;
  companyField: string;
  district: string;
  city: string;
  workMode: 'حضوري' | 'هجين' | 'عن بُعد';
  shiftType: string;
  monthlySalaryEgp: number;
  estimatedRoundTripCostEgp: number;
  estimatedRoundTripMinutes: number;
  requiredSkills: string[];
  replyPromiseDays: number;
  replyRatePercent: number;
  realDaySummary: string;
  hardestParts: string[];
  isDemo: true;
}

export interface CommuteSettings {
  dailyCostEgp: number;
  dailyMinutes: number;
  workDaysPerMonth: number;
  useCustomGlobal?: boolean;
}

export interface RealSalaryBreakdown {
  nominalSalaryEgp: number;
  monthlyCommuteCostEgp: number;
  realSalaryEgp: number;
  dailyCommuteMinutes: number;
  monthlyCommuteHours: number;
}

export interface JobMatchResult {
  job: DemoJob;
  matchPercent: number;
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[];
}

export interface OneSkillAwayResult {
  skill: string;
  unlockedCount: number;
  newlyPerfectCount: number;
  averageMatchGain: number;
  affectedJobIds: string[];
  affectedJobTitles: string[];
}

export interface TaskScenario {
  id: string;
  title: string;
  channel: string;
  customerLabel: string;
  customerMessage: string;
  contextNotes: string[];
  targetHint: string;
  language?: 'ar' | 'en';
  rubricSummary?: string;
}

export interface HiddenPersonalInfo {
  fullName: string;
  photoStatus: string;
  gender: string;
  address: string;
}

export type GigStatus = 'open' | 'applied' | 'submitted' | 'completed';

export interface FirstGig {
  id: string;
  title: string;
  companyName: string;
  field: string;
  scope: string;
  deadline: string;
  payEgp: number;
  relatedSkills: string[];
  status: GigStatus;
  isDemo?: boolean;
  seekerSubmissionNote?: string;
  appliedAt?: string;
  submittedAt?: string;
  completedAt?: string;
  companyCompletionNote?: string;
}

export interface CompletedGigRecord {
  id: string;
  gigId: string;
  title: string;
  companyName: string;
  scope: string;
  payEgp: number;
  completedAt: string;
  relatedSkills: string[];
  companyCompletionNote?: string;
}

export interface SeekerProfileState {
  anonymousCode: string;
  hiddenPersonalInfo: HiddenPersonalInfo;
  cvFileName: string | null;
  cvExtractedPending: CandidateSkill[];
  skills: CandidateSkill[];
  skillsConfirmed: boolean;
  latestTaskEvaluation: TaskEvaluationResult | null;
  commute: CommuteSettings;
  perJobCommuteOverrides: Record<string, { dailyCostEgp: number; dailyMinutes: number }>;
  approvedJobIds: string[];
  savedJobIds: string[];
  applications: ApplicationRecord[];
  gigs: FirstGig[];
  completedGigs: CompletedGigRecord[];
}
