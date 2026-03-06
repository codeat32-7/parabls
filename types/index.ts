// ============================================
// parablr - TypeScript Type Definitions
// ============================================

// ============================================
// User & Profile Types
// ============================================

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  currentCompany: string | null;
  currentRole: string | null;
  yearsExperience: number | null;
  skills: string[];
  dailyWork: string | null;
  reasonForChange: string | null;
  targetRoles: string[];
  locationPrefs: LocationPreference;
  industryPrefs: string[];
  workModePrefs: WorkMode[];
  riskAppetite: RiskAppetite | null;
  /** Rich 2-3 sentence narrative of who this person is professionally. Used for AI job matching. */
  narrativeProfile: string | null;
  /** Plain-text hints about compensation expectations (e.g. "above 20 LPA"). */
  compensationSignals: string | null;
  /** How actively they are job hunting: passive / active / urgent */
  urgency: 'passive' | 'active' | 'urgent' | null;
  onboardingComplete: boolean;
  /** True after user sets password via reset-password flow; false for new accounts using temp password */
  passwordSetByUser: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface LocationPreference {
  locations: string[];
  willingToRelocate: boolean;
  remotePreferred: boolean;
}

export type WorkMode = 'remote' | 'hybrid' | 'office';
export type RiskAppetite = 'stable' | 'growth-ok' | 'any';

// ============================================
// Conversation Types
// ============================================

export interface Conversation {
  id: string;
  userId: string;
  messages: ChatMessage[];
  createdAt: Date;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  extracted?: Record<string, unknown>;
}

export interface OnboardingState {
  currentQuestion: OnboardingField | null;
  completedFields: OnboardingField[];
  isComplete: boolean;
}

export type OnboardingField =
  | 'currentCompany'
  | 'currentRole'
  | 'dailyWork'
  | 'skills'
  | 'yearsExperience'
  | 'reasonForChange'
  | 'urgency'
  | 'targetRoles'
  | 'targetRoleSynonyms'
  | 'functionalKeywords'
  | 'locationPrefs'
  | 'industryPrefs'
  | 'workModePrefs'
  | 'riskAppetite'
  | 'compensationSignals'
  | 'narrativeProfile';

// ============================================
// Scan Criteria Types
// ============================================

export interface ScanCriteria {
  id: string;
  userId: string;
  targetTitles: string[];
  /** Adjacent/synonymous job titles for broader search — generated during onboarding. */
  targetRoleSynonyms: string[];
  /** Functional single words that appear in job titles (e.g. "implementation", "onboarding"). Used by medium pass. */
  functionalKeywords: string[];
  includeKeywords: string[];
  excludeKeywords: string[];
  roleLevels: RoleLevel[];
  timeWindowDays: number;
  locations: string[];
  workModes: WorkMode[];
  industries: string[];
  domains: string[];
  compensationMin: number | null;
  compensationMax: number | null;
  updatedAt: Date;
}

export type RoleLevel = 'ic' | 'lead' | 'manager' | 'director' | 'executive';

// ============================================
// Company Types
// ============================================

export interface Company {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sectors: string[];
  hqLocation: string | null;
  stage: CompanyStage | null;
  employeeRange: string | null;
  atsType: ATSType;
  atsIdentifier: string | null;
  careerPageUrl: string | null;
  logoUrl: string | null;
  linkedinUrl: string | null;
  glassdoorUrl: string | null;
  addedBy: 'curated' | 'user' | 'auto';
  lastScannedAt: Date | null;
  jobCount: number;
  createdAt: Date;
}

export type CompanyStage = 
  | 'seed' 
  | 'series-a' 
  | 'series-b' 
  | 'series-c' 
  | 'growth' 
  | 'public' 
  | 'enterprise';

export type ATSType = 
  | 'greenhouse' 
  | 'lever' 
  | 'ashby' 
  | 'workday' 
  | 'workable' 
  | 'recruitee' 
  | 'bamboohr'
  | 'custom';

export interface UserCompany {
  userId: string;
  companyId: string;
  followedAt: Date;
  notifyOnNew: boolean;
}

// ============================================
// Job Types
// ============================================

export interface Job {
  id: string;
  companyId: string;
  company?: Company;
  externalId: string;
  title: string;
  description: string | null;
  location: string | null;
  workMode: WorkMode | null;
  department: string | null;
  seniorityLevel: string | null;
  requiredSkills: string[];
  niceToHaveSkills: string[];
  responsibilities: string[];
  salaryRange: string | null;
  externalUrl: string;
  source: string;
  postedAt: Date | null;
  scrapedAt: Date;
}

export interface UserJob {
  id: string;
  userId: string;
  jobId: string;
  job?: Job;
  status: JobStatus;
  fitScore: FitScore | null;
  fitReasoning: string | null;
  skillMatch?: SkillMatch;
  rejectionReason: RejectionReason | null;
  rejectionNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type JobStatus = 
  | 'new' 
  | 'shortlisted' 
  | 'rejected' 
  | 'outreach_sent' 
  | 'replied' 
  | 'interviewing'
  | 'offer'
  | 'closed';

export type FitScore = 'strong_fit' | 'good_fit' | 'stretch' | 'poor_fit';

export interface SkillMatch {
  matched: string[];
  missing: string[];
  transferable: { from: string; to: string }[];
}

export type RejectionReason =
  | 'compensation_mismatch'
  | 'role_unclear'
  | 'culture_concern'
  | 'tech_mismatch'
  | 'company_risk'
  | 'location_mismatch'
  | 'experience_mismatch'
  | 'other';

// ============================================
// Pipeline State Types
// ============================================

export type PipelineStage = 'cheap' | 'medium' | 'expensive';
export type PipelineStatus = 'fetching' | 'cheap' | 'medium' | 'expensive' | 'idle';

export interface PipelineState {
  id: string;
  userId: string;
  runId: string;
  startedAt: Date;
  lastStage: PipelineStage | null;
  cheapProcessed: number;
  cheapPassed: number;
  mediumProcessed: number;
  mediumPassed: number;
  expensiveProcessed: number;
  intelligencePushed: number;
  status: PipelineStatus;
  pendingCheapJobIds: string[];
  pendingMediumJobIds: string[];
  pendingExpensiveJobIds: string[];
  lastMediumPassedJobIds: string[];
  updatedAt: Date;
}

// ============================================
// Outreach Types
// ============================================

export interface Contact {
  name: string;
  email: string;
  title: string | null;
  linkedinUrl: string | null;
  confidence: number; // 0-100
  source: string;
}

export interface Outreach {
  id: string;
  userJobId: string;
  contact: Contact | null;
  emailSubject: string | null;
  emailBody: string | null;
  emailSentAt: Date | null;
  status: OutreachStatus;
  followUpDate: Date | null;
  createdAt: Date;
}

export type OutreachStatus = 
  | 'draft' 
  | 'ready' 
  | 'sent' 
  | 'opened' 
  | 'replied' 
  | 'follow_up_due'
  | 'no_response';

// ============================================
// Resume Types
// ============================================

export interface Resume {
  id: string;
  userId: string;
  summary: string | null;
  experience: Experience[];
  education: Education[];
  skillsSection: SkillsSection | null;
  projects: Project[];
  certifications: string[];
  publicSlug: string | null;
  isPublic: boolean;
  updatedAt: Date;
}

export interface Experience {
  id: string;
  company: string;
  title: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  current: boolean;
  bullets: string[];
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field: string | null;
  graduationYear: number | null;
}

export interface SkillsSection {
  technical: string[];
  tools: string[];
  soft: string[];
  languages: string[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  url: string | null;
  technologies: string[];
}

// ============================================
// Sector Constants
// ============================================

export const SECTORS = [
  'IT Services',
  'SaaS',
  'Proptech',
  'FM',
  'Fintech',
  'AI/ML',
  'DevTools',
  'Cloud Infrastructure',
  'HealthTech',
  'EdTech',
  'E-commerce',
  'Cybersecurity',
  'Enterprise Software',
  'Consulting',
  'Data & Analytics',
  'Media & Entertainment',
  'Gaming',
  'Blockchain/Web3',
  'IoT',
  'Telecommunications',
  'Manufacturing Tech',
  'Startup (General)',
] as const;

export type Sector = typeof SECTORS[number];

// ============================================
// API Response Types
// ============================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ============================================
// AI Response Types
// ============================================

export interface ChatCompletionResponse {
  message: string;
  extracted?: Record<string, unknown>;
  complete?: boolean;
  readyForAccount?: boolean;
  nextQuestion?: OnboardingField;
  suggestions?: {
    targetRoles?: string[] | null;
    dailyWork?: string | null;
  } | null;
}

export interface FitAnalysisResponse {
  fitScore: FitScore;
  reasoning: string;
  skillMatch: SkillMatch;
  concerns: string[];
  highlights: string[];
}

export interface EmailDraftResponse {
  subject: string;
  body: string;
}
