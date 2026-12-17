export type WorkMode = 'remote' | 'hybrid' | 'on-site' | '';

export type JobLevel = 'Internship' | 'Entry level' | 'Mid' | 'Senior' | 'Lead' | '';

export type JobFeedStatus = 'active' | 'expired' | 'hidden';

export type SourceAdapterType =
  | 'greenhouse'
  | 'lever'
  | 'ashby'
  | 'adzuna'
  | 'usajobs'
  | 'remotive'
  | 'rss'
  | 'json'
  | 'csv'
  | 'permissioned'
  | 'manual';

export interface JobFeedJobRecord {
  id: string;
  title: string;
  company: string;
  companyLogoUrl?: string;
  location: string;
  country: string;
  workMode: WorkMode;
  level: JobLevel;
  field: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string;
  description: string; // Cleaned, sanitized HTML
  summary?: string;
  applyUrl: string; // Always original posting link
  source: string;
  sourceId?: string;
  sourceJobId: string;
  attribution?: string;
  postedAt: string;
  importedAt: string;
  expiresAt: string;
  expiredAt?: string;
  status: JobFeedStatus;
  visaSponsorship?: boolean | null;
  flagged?: boolean;
  flagReason?: string;
  dedupeHash?: string;
  aiCleaned?: boolean;
}

export interface JobFeedPermissionRecord {
  granted: boolean;
  grantedBy: string;
  grantedDate: string;
  notes?: string;
}

export interface JobFeedSourceConfig {
  id: string;
  name: string;
  type: SourceAdapterType;
  enabled: boolean;
  companyOrToken?: string;
  feedUrl?: string;
  country?: string;
  termsUrl: string;
  attributionText: string;
  hasApiKeyConfigured?: boolean;
  permission?: JobFeedPermissionRecord;
  columnMapping?: Record<string, string>;
  lastRunAt?: string;
  lastRunStatus?: 'success' | 'partial' | 'error' | 'idle';
  lastError?: string;
  jobCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface JobFeedImportRunLog {
  id: string;
  sourceId: string;
  sourceName: string;
  sourceType: SourceAdapterType;
  startedAt: string;
  finishedAt: string;
  status: 'success' | 'partial' | 'error';
  jobsFound: number;
  newCount: number;
  updatedCount: number;
  expiredCount: number;
  flaggedCount: number;
  errors: string[];
  retriedFromLogId?: string;
}

export type BrandThemePresetId =
  | 'ocean-blue'
  | 'cobalt-slate'
  | 'sky-graphite'
  | 'arctic-indigo';

export interface JobFeedSettings {
  themeMode: 'light' | 'dark';
  brandThemePreset: BrandThemePresetId;
  primaryColorHex: string;
  surfaceTintHex: string;
  siteName: string;
  scheduleEnabled: boolean;
  scheduleCadence: 'daily' | '12h' | 'manual';
  aiCleanupEnabled: boolean;
  enabledAdapters: Record<SourceAdapterType, boolean>;
  lastScheduledRunAt?: string;
}

export interface JobFeedAuthStatus {
  adminEmail: string;
  authenticated: boolean;
  authMethod: 'google' | 'admin-session' | 'none';
  signedInEmail?: string | null;
}

export interface JobFeedDashboardStats {
  totalActiveJobs: number;
  totalJobs: number;
  flaggedJobsCount: number;
  expiredJobsCount: number;
  hiddenJobsCount: number;
  jobsPerSource: Array<{ source: string; count: number; activeCount: number }>;
  topCountries: Array<{ country: string; count: number }>;
  topFields: Array<{ field: string; count: number }>;
  lastRun: JobFeedImportRunLog | null;
  recentErrors: Array<{ logId: string; sourceName: string; finishedAt: string; errors: string[] }>;
}
