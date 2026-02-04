// ============================================
// ScoutOne - Supabase Client
// ============================================

// This file will be configured once Supabase is set up
// For now, we'll use a placeholder that stores data in memory

import {
  UserProfile,
  ScanCriteria,
  Company,
  Job,
  UserJob,
  Resume,
  Conversation,
  ChatMessage,
} from '@/types';

// ============================================
// Temporary In-Memory Store (Development Only)
// Replace with Supabase once configured
// ============================================

interface InMemoryStore {
  profile: UserProfile | null;
  scanCriteria: ScanCriteria | null;
  companies: Company[];
  jobs: Job[];
  userJobs: UserJob[];
  resume: Resume | null;
  conversation: Conversation | null;
}

const store: InMemoryStore = {
  profile: null,
  scanCriteria: null,
  companies: [],
  jobs: [],
  userJobs: [],
  resume: null,
  conversation: null,
};

// ============================================
// Profile Operations
// ============================================

export async function getProfile(): Promise<UserProfile | null> {
  return store.profile;
}

export async function updateProfile(
  updates: Partial<UserProfile>
): Promise<UserProfile> {
  if (!store.profile) {
    store.profile = {
      id: 'temp-user-id',
      email: '',
      fullName: '',
      currentCompany: null,
      currentRole: null,
      yearsExperience: null,
      skills: [],
      dailyWork: null,
      reasonForChange: null,
      targetRoles: [],
      locationPrefs: { locations: [], willingToRelocate: false, remotePreferred: true },
      industryPrefs: [],
      workModePrefs: [],
      riskAppetite: null,
      onboardingComplete: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...updates,
    };
  } else {
    store.profile = { ...store.profile, ...updates, updatedAt: new Date() };
  }
  return store.profile;
}

// ============================================
// Scan Criteria Operations
// ============================================

export async function getScanCriteria(): Promise<ScanCriteria | null> {
  return store.scanCriteria;
}

export async function updateScanCriteria(
  updates: Partial<ScanCriteria>
): Promise<ScanCriteria> {
  if (!store.scanCriteria) {
    store.scanCriteria = {
      id: 'temp-criteria-id',
      userId: 'temp-user-id',
      targetTitles: [],
      includeKeywords: [],
      excludeKeywords: [],
      roleLevels: [],
      timeWindowDays: 30,
      locations: [],
      workModes: [],
      industries: [],
      domains: [],
      compensationMin: null,
      compensationMax: null,
      updatedAt: new Date(),
      ...updates,
    };
  } else {
    store.scanCriteria = { ...store.scanCriteria, ...updates, updatedAt: new Date() };
  }
  return store.scanCriteria;
}

// ============================================
// Company Operations
// ============================================

export async function getCompanies(): Promise<Company[]> {
  return store.companies;
}

export async function getCompanyById(id: string): Promise<Company | null> {
  return store.companies.find((c) => c.id === id) || null;
}

export async function addCompany(company: Omit<Company, 'id' | 'createdAt'>): Promise<Company> {
  const newCompany: Company = {
    ...company,
    id: `company-${Date.now()}`,
    createdAt: new Date(),
  };
  store.companies.push(newCompany);
  return newCompany;
}

// ============================================
// Job Operations
// ============================================

export async function getJobs(): Promise<Job[]> {
  return store.jobs;
}

export async function addJobs(jobs: Omit<Job, 'id' | 'scrapedAt'>[]): Promise<Job[]> {
  const newJobs: Job[] = jobs.map((job, index) => ({
    ...job,
    id: `job-${Date.now()}-${index}`,
    scrapedAt: new Date(),
  }));
  store.jobs.push(...newJobs);
  return newJobs;
}

// ============================================
// User Job Operations
// ============================================

export async function getUserJobs(): Promise<UserJob[]> {
  return store.userJobs.map((uj) => ({
    ...uj,
    job: store.jobs.find((j) => j.id === uj.jobId),
  }));
}

export async function getUserJobsByStatus(status: string): Promise<UserJob[]> {
  return store.userJobs
    .filter((uj) => uj.status === status)
    .map((uj) => ({
      ...uj,
      job: store.jobs.find((j) => j.id === uj.jobId),
    }));
}

export async function updateUserJob(
  jobId: string,
  updates: Partial<UserJob>
): Promise<UserJob | null> {
  const index = store.userJobs.findIndex((uj) => uj.jobId === jobId);
  if (index === -1) {
    // Create new user job
    const newUserJob: UserJob = {
      id: `user-job-${Date.now()}`,
      userId: 'temp-user-id',
      jobId,
      status: 'new',
      fitScore: null,
      fitReasoning: null,
      rejectionReason: null,
      rejectionNotes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...updates,
    };
    store.userJobs.push(newUserJob);
    return newUserJob;
  }

  store.userJobs[index] = {
    ...store.userJobs[index],
    ...updates,
    updatedAt: new Date(),
  };
  return store.userJobs[index];
}

// ============================================
// Resume Operations
// ============================================

export async function getResume(): Promise<Resume | null> {
  return store.resume;
}

export async function updateResume(updates: Partial<Resume>): Promise<Resume> {
  if (!store.resume) {
    store.resume = {
      id: 'temp-resume-id',
      userId: 'temp-user-id',
      summary: null,
      experience: [],
      education: [],
      skillsSection: null,
      projects: [],
      certifications: [],
      publicSlug: null,
      isPublic: false,
      updatedAt: new Date(),
      ...updates,
    };
  } else {
    store.resume = { ...store.resume, ...updates, updatedAt: new Date() };
  }
  return store.resume;
}

// ============================================
// Conversation Operations
// ============================================

export async function getConversation(): Promise<Conversation | null> {
  return store.conversation;
}

export async function addMessage(message: Omit<ChatMessage, 'id' | 'timestamp'>): Promise<ChatMessage> {
  const newMessage: ChatMessage = {
    ...message,
    id: `msg-${Date.now()}`,
    timestamp: new Date(),
  };

  if (!store.conversation) {
    store.conversation = {
      id: 'temp-conversation-id',
      userId: 'temp-user-id',
      messages: [newMessage],
      createdAt: new Date(),
    };
  } else {
    store.conversation.messages.push(newMessage);
  }

  return newMessage;
}

export async function clearConversation(): Promise<void> {
  store.conversation = null;
}

// ============================================
// Initialize with seed data (for development)
// ============================================

export async function seedCompanies(): Promise<void> {
  const seedData: Omit<Company, 'id' | 'createdAt'>[] = [
    {
      name: 'Stripe',
      slug: 'stripe',
      description: 'Payment infrastructure for the internet',
      sectors: ['Fintech', 'SaaS'],
      hqLocation: 'San Francisco, CA',
      stage: 'growth',
      employeeRange: '5000+',
      atsType: 'greenhouse',
      atsIdentifier: 'stripe',
      careerPageUrl: 'https://stripe.com/jobs',
      logoUrl: null,
      linkedinUrl: 'https://linkedin.com/company/stripe',
      glassdoorUrl: null,
      addedBy: 'curated',
      lastScannedAt: null,
      jobCount: 0,
    },
    {
      name: 'Razorpay',
      slug: 'razorpay',
      description: 'Payment gateway for India',
      sectors: ['Fintech', 'SaaS'],
      hqLocation: 'Bangalore, India',
      stage: 'series-c',
      employeeRange: '1000-5000',
      atsType: 'lever',
      atsIdentifier: 'razorpay',
      careerPageUrl: 'https://razorpay.com/careers',
      logoUrl: null,
      linkedinUrl: 'https://linkedin.com/company/razorpay',
      glassdoorUrl: null,
      addedBy: 'curated',
      lastScannedAt: null,
      jobCount: 0,
    },
    {
      name: 'Freshworks',
      slug: 'freshworks',
      description: 'Customer engagement software',
      sectors: ['SaaS', 'Enterprise Software'],
      hqLocation: 'Chennai, India',
      stage: 'public',
      employeeRange: '5000+',
      atsType: 'greenhouse',
      atsIdentifier: 'freshworks',
      careerPageUrl: 'https://www.freshworks.com/careers',
      logoUrl: null,
      linkedinUrl: 'https://linkedin.com/company/freshworks',
      glassdoorUrl: null,
      addedBy: 'curated',
      lastScannedAt: null,
      jobCount: 0,
    },
    {
      name: 'Zoho',
      slug: 'zoho',
      description: 'Business software suite',
      sectors: ['SaaS', 'Enterprise Software'],
      hqLocation: 'Chennai, India',
      stage: 'enterprise',
      employeeRange: '10000+',
      atsType: 'custom',
      atsIdentifier: null,
      careerPageUrl: 'https://www.zoho.com/careers',
      logoUrl: null,
      linkedinUrl: 'https://linkedin.com/company/zoho',
      glassdoorUrl: null,
      addedBy: 'curated',
      lastScannedAt: null,
      jobCount: 0,
    },
    {
      name: 'Atlassian',
      slug: 'atlassian',
      description: 'Team collaboration software',
      sectors: ['SaaS', 'DevTools'],
      hqLocation: 'Sydney, Australia',
      stage: 'public',
      employeeRange: '5000+',
      atsType: 'greenhouse',
      atsIdentifier: 'atlassian',
      careerPageUrl: 'https://www.atlassian.com/company/careers',
      logoUrl: null,
      linkedinUrl: 'https://linkedin.com/company/atlassian',
      glassdoorUrl: null,
      addedBy: 'curated',
      lastScannedAt: null,
      jobCount: 0,
    },
  ];

  for (const company of seedData) {
    await addCompany(company);
  }
}
