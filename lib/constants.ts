// ============================================
// ScoutOne - Application Constants
// ============================================

export const APP_NAME = 'ScoutOne';
export const APP_DESCRIPTION = 'Your AI job scout - Jobs found for you';
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

// ============================================
// Navigation
// ============================================

export const NAV_ITEMS = [
  {
    name: 'Jobs',
    href: '/jobs',
    icon: 'Briefcase',
    description: 'AI-curated job opportunities',
  },
  {
    name: 'Criteria',
    href: '/criteria',
    icon: 'SlidersHorizontal',
    description: 'Control your job search',
  },
  {
    name: 'Applications',
    href: '/applications',
    icon: 'Send',
    description: 'Track your progress',
  },
  {
    name: 'Resume',
    href: '/resume',
    icon: 'FileText',
    description: 'Your public profile',
  },
] as const;

// ============================================
// Onboarding Questions
// ============================================

export const ONBOARDING_QUESTIONS = {
  currentCompany: "Where do you currently work?",
  currentRole: "What's your role there?",
  dailyWork: "What does a typical day look like for you? What kind of work do you do most often?",
  skills: "What are the main skills or technologies you work with?",
  yearsExperience: "How many years of experience do you have in your field?",
  reasonForChange: "What's making you consider a change? (No pressure, just curious)",
  targetRoles: "What kind of roles are you looking for next?",
  locationPrefs: "Any location preferences? Remote, specific cities, open to relocation?",
  industryPrefs: "Any industries or sectors you're particularly interested in?",
  workModePrefs: "Do you prefer remote, hybrid, or office work?",
  riskAppetite: "How do you feel about company stability? Prefer established companies, or open to startups?",
} as const;

// ============================================
// Fit Score Labels
// ============================================

export const FIT_SCORE_LABELS = {
  strong_fit: {
    label: 'Strong Fit',
    color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    description: 'Excellent match for your profile',
  },
  good_fit: {
    label: 'Good Fit',
    color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    description: 'Solid match with minor gaps',
  },
  stretch: {
    label: 'Stretch',
    color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    description: 'Challenging but achievable',
  },
  poor_fit: {
    label: 'Poor Fit',
    color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    description: 'Significant misalignment',
  },
} as const;

// ============================================
// Job Status Labels
// ============================================

export const JOB_STATUS_LABELS = {
  new: { label: 'New', color: 'bg-gray-100 text-gray-800' },
  shortlisted: { label: 'Shortlisted', color: 'bg-blue-100 text-blue-800' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800' },
  outreach_sent: { label: 'Outreach Sent', color: 'bg-purple-100 text-purple-800' },
  replied: { label: 'Replied', color: 'bg-green-100 text-green-800' },
  interviewing: { label: 'Interviewing', color: 'bg-indigo-100 text-indigo-800' },
  offer: { label: 'Offer', color: 'bg-emerald-100 text-emerald-800' },
  closed: { label: 'Closed', color: 'bg-gray-100 text-gray-800' },
} as const;

// ============================================
// Rejection Reasons
// ============================================

export const REJECTION_REASONS = {
  compensation_mismatch: 'Compensation mismatch',
  role_unclear: 'Role unclear',
  culture_concern: 'Culture concern',
  tech_mismatch: 'Tech stack mismatch',
  company_risk: 'Company risk/stability',
  location_mismatch: 'Location mismatch',
  experience_mismatch: 'Experience level mismatch',
  other: 'Other',
} as const;

// ============================================
// Time Window Options
// ============================================

export const TIME_WINDOW_OPTIONS = [
  { value: 7, label: 'Last 7 days' },
  { value: 14, label: 'Last 14 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 60, label: 'Last 60 days' },
  { value: 90, label: 'Last 90 days' },
] as const;

// ============================================
// Work Mode Options
// ============================================

export const WORK_MODE_OPTIONS = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'office', label: 'Office' },
] as const;

// ============================================
// Role Level Options
// ============================================

export const ROLE_LEVEL_OPTIONS = [
  { value: 'ic', label: 'Individual Contributor' },
  { value: 'lead', label: 'Tech Lead' },
  { value: 'manager', label: 'Manager' },
  { value: 'director', label: 'Director' },
  { value: 'executive', label: 'Executive' },
] as const;

// ============================================
// Company Stage Options
// ============================================

export const COMPANY_STAGE_OPTIONS = [
  { value: 'seed', label: 'Seed Stage' },
  { value: 'series-a', label: 'Series A' },
  { value: 'series-b', label: 'Series B' },
  { value: 'series-c', label: 'Series C+' },
  { value: 'growth', label: 'Growth Stage' },
  { value: 'public', label: 'Public Company' },
  { value: 'enterprise', label: 'Enterprise' },
] as const;
