import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { signInWithPopup } from 'firebase/auth';
import { auth, db, googleProvider, handleFirestoreError, OperationType, signOutFromFirebase } from '../firebase';
import {
  BrandThemePresetId,
  JobFeedAuthStatus,
  JobFeedDashboardStats,
  JobFeedImportRunLog,
  JobFeedJobRecord,
  JobFeedSettings,
  JobFeedSourceConfig,
  SourceAdapterType,
} from '../types/jobfeed';
import { autoHideExpiredJobs, computeDedupeHash } from '../utils/jobfeedSanitizer';

export const JOBFEED_LOCAL_STORAGE_KEY = 'jobfeed_importer_local_state_v1';

export const BRAND_THEME_PRESETS: Record<
  BrandThemePresetId,
  {
    id: BrandThemePresetId;
    label: string;
    primaryHex: string;
    primaryHoverHex: string;
    surfaceTintHex: string;
    description: string;
  }
> = {
  'ocean-blue': {
    id: 'ocean-blue',
    label: 'Neutral Blue & White (Default)',
    primaryHex: '#1D4ED8',
    primaryHoverHex: '#1E40AF',
    surfaceTintHex: '#EFF6FF',
    description: 'Clean high-contrast blue primary with crisp white workspace cards.',
  },
  'cobalt-slate': {
    id: 'cobalt-slate',
    label: 'Cobalt & Warm Slate',
    primaryHex: '#1E40AF',
    primaryHoverHex: '#1E3A8A',
    surfaceTintHex: '#F1F5F9',
    description: 'Deep institutional cobalt accents paired with neutral slate surfaces.',
  },
  'sky-graphite': {
    id: 'sky-graphite',
    label: 'Cerulean Blue & Crisp Ice',
    primaryHex: '#0284C7',
    primaryHoverHex: '#0369A1',
    surfaceTintHex: '#F0F9FF',
    description: 'Bright cerulean highlights over clean ice-tinted card borders.',
  },
  'arctic-indigo': {
    id: 'arctic-indigo',
    label: 'Nordic Indigo & Paper',
    primaryHex: '#2563EB',
    primaryHoverHex: '#1D4ED8',
    surfaceTintHex: '#F8FAFC',
    description: 'Crisp sapphire blue tuned for high density editorial tables.',
  },
};

export interface JobFeedStatePayload {
  sources: JobFeedSourceConfig[];
  jobs: JobFeedJobRecord[];
  logs: JobFeedImportRunLog[];
  settings: JobFeedSettings;
  stats: JobFeedDashboardStats;
}

export const DEFAULT_CLIENT_SETTINGS: JobFeedSettings = {
  themeMode: 'light',
  brandThemePreset: 'ocean-blue',
  primaryColorHex: '#1D4ED8',
  surfaceTintHex: '#EFF6FF',
  siteName: 'JobFeed Importer',
  scheduleEnabled: true,
  scheduleCadence: 'daily',
  aiCleanupEnabled: true,
  enabledAdapters: {
    greenhouse: true,
    lever: true,
    ashby: true,
    adzuna: true,
    usajobs: true,
    remotive: true,
    rss: true,
    json: true,
    csv: true,
    permissioned: true,
    manual: true,
  },
};

export function createClientSeedState(): JobFeedStatePayload {
  const now = Date.now();
  const isoNow = new Date(now).toISOString();
  const expiresIso = new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();

  const seedSource: JobFeedSourceConfig = {
    id: 'src_greenhouse_sample',
    name: 'Waitukubuli CleanTech (Greenhouse Public Board)',
    type: 'greenhouse',
    enabled: true,
    companyOrToken: 'waitukubulicleantech',
    country: 'Dominica',
    termsUrl: 'https://developers.greenhouse.io/job-board.html',
    attributionText: 'Powered by Greenhouse Public Job Board API',
    lastRunAt: isoNow,
    lastRunStatus: 'success',
    jobCount: 3,
    createdAt: isoNow,
    updatedAt: isoNow,
  };

  const seedJobs: JobFeedJobRecord[] = [
    {
      id: 'jf_seed_001',
      title: 'Senior Full-Stack Platform Engineer',
      company: 'Waitukubuli CleanTech',
      location: 'Roseau, St. George',
      country: 'Dominica',
      workMode: 'remote',
      level: 'Senior',
      field: 'Software Engineering',
      salaryMin: 95000,
      salaryMax: 125000,
      salaryCurrency: 'USD',
      description:
        '<p>Build telemetry pipelines supporting distributed geothermal microgrids across the Caribbean.</p><ul><li>TypeScript, React, PostgreSQL</li></ul>',
      summary:
        'Lead development of distributed geothermal telemetry platforms using TypeScript and React.',
      applyUrl: 'https://boards.greenhouse.io/waitukubulicleantech/jobs/seed-001',
      source: 'Greenhouse',
      sourceId: seedSource.id,
      sourceJobId: 'gh_seed_001',
      attribution: 'Source: Greenhouse · Powered by Greenhouse Public Job Board API',
      postedAt: new Date(now - 2 * 86400000).toISOString(),
      importedAt: isoNow,
      expiresAt: expiresIso,
      status: 'active',
      visaSponsorship: true,
      flagged: false,
      dedupeHash: computeDedupeHash('Senior Full-Stack Platform Engineer', 'Waitukubuli CleanTech', 'Roseau, St. George'),
    },
    {
      id: 'jf_seed_002',
      title: 'Data Operations Analyst',
      company: 'Caribbean Blue Systems',
      location: 'Kingston',
      country: 'Jamaica',
      workMode: 'hybrid',
      level: 'Mid',
      field: 'Data & Analytics',
      salaryMin: null,
      salaryMax: null,
      description: '<p>Audit SQL reporting pipelines and publish weekly labor-market snapshots.</p>',
      summary: 'Manage analytical reporting pipelines in a hybrid Kingston schedule.',
      applyUrl: 'https://remotive.com/remote-jobs/data/sample-data-ops-002',
      source: 'Remotive',
      sourceJobId: 'rem_seed_002',
      attribution: 'Source: Remotive · Attribution required per Remotive API Terms',
      postedAt: new Date(now - 3 * 86400000).toISOString(),
      importedAt: isoNow,
      expiresAt: expiresIso,
      status: 'active',
      visaSponsorship: null,
      flagged: false,
      dedupeHash: computeDedupeHash('Data Operations Analyst', 'Caribbean Blue Systems', 'Kingston'),
    },
    {
      id: 'jf_seed_003',
      title: 'Junior Cloud Infrastructure Associate',
      company: 'Atlantic Grid Labs',
      location: 'Toronto, ON',
      country: 'Canada',
      workMode: 'on-site',
      level: 'Entry level',
      field: 'Cloud & DevOps',
      salaryMin: 64000,
      salaryMax: 78000,
      salaryCurrency: 'CAD',
      description: '<p>Support automated CI/CD releases and container observability alongside senior engineers.</p>',
      summary: 'Assist senior engineers with CI/CD automation and observability in Toronto.',
      applyUrl: 'https://jobs.lever.co/atlanticgridlabs/sample-cloud-003',
      source: 'Lever',
      sourceJobId: 'lev_seed_003',
      attribution: 'Source: Lever Public Postings API',
      postedAt: new Date(now - 86400000).toISOString(),
      importedAt: isoNow,
      expiresAt: expiresIso,
      status: 'active',
      visaSponsorship: false,
      flagged: false,
      dedupeHash: computeDedupeHash('Junior Cloud Infrastructure Associate', 'Atlantic Grid Labs', 'Toronto, ON'),
    },
  ];

  const seedLog: JobFeedImportRunLog = {
    id: 'log_seed_initial',
    sourceId: seedSource.id,
    sourceName: seedSource.name,
    sourceType: 'greenhouse',
    startedAt: isoNow,
    finishedAt: isoNow,
    status: 'success',
    jobsFound: 3,
    newCount: 3,
    updatedCount: 0,
    expiredCount: 0,
    flaggedCount: 0,
    errors: [],
  };

  return {
    sources: [seedSource],
    jobs: seedJobs,
    logs: [seedLog],
    settings: { ...DEFAULT_CLIENT_SETTINGS },
    stats: computeStatsFromData(seedJobs, [seedLog]),
  };
}

export function computeStatsFromData(
  jobs: JobFeedJobRecord[],
  logs: JobFeedImportRunLog[]
): JobFeedDashboardStats {
  const active = jobs.filter((j) => j.status === 'active' && !j.flagged);
  const srcMap = new Map<string, { count: number; activeCount: number }>();
  const cMap = new Map<string, number>();
  const fMap = new Map<string, number>();

  for (const job of jobs) {
    const src = job.source || 'Unknown';
    const prev = srcMap.get(src) || { count: 0, activeCount: 0 };
    prev.count += 1;
    if (job.status === 'active' && !job.flagged) prev.activeCount += 1;
    srcMap.set(src, prev);

    if (job.status === 'active' && !job.flagged) {
      cMap.set(job.country || 'Unspecified', (cMap.get(job.country || 'Unspecified') || 0) + 1);
      fMap.set(job.field || 'General', (fMap.get(job.field || 'General') || 0) + 1);
    }
  }

  return {
    totalActiveJobs: active.length,
    totalJobs: jobs.length,
    flaggedJobsCount: jobs.filter((j) => Boolean(j.flagged)).length,
    expiredJobsCount: jobs.filter((j) => j.status === 'expired').length,
    hiddenJobsCount: jobs.filter((j) => j.status === 'hidden').length,
    jobsPerSource: Array.from(srcMap.entries())
      .map(([source, counts]) => ({ source, ...counts }))
      .sort((a, b) => b.count - a.count),
    topCountries: Array.from(cMap.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    topFields: Array.from(fMap.entries())
      .map(([field, count]) => ({ field, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    lastRun: logs[0] || null,
    recentErrors: logs
      .filter((l) => l.errors && l.errors.length > 0)
      .slice(0, 5)
      .map((l) => ({
        logId: l.id,
        sourceName: l.sourceName,
        finishedAt: l.finishedAt,
        errors: l.errors,
      })),
  };
}

export function loadLocalJobFeedState(): JobFeedStatePayload {
  try {
    if (typeof localStorage === 'undefined') return createClientSeedState();
    const raw = localStorage.getItem(JOBFEED_LOCAL_STORAGE_KEY);
    if (!raw) return createClientSeedState();
    const parsed = JSON.parse(raw) as JobFeedStatePayload;
    if (parsed && Array.isArray(parsed.jobs) && Array.isArray(parsed.sources)) {
      const { jobs } = autoHideExpiredJobs(parsed.jobs);
      return {
        sources: parsed.sources,
        jobs,
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        settings: { ...DEFAULT_CLIENT_SETTINGS, ...(parsed.settings || {}) },
        stats: computeStatsFromData(jobs, Array.isArray(parsed.logs) ? parsed.logs : []),
      };
    }
  } catch {
    // ignore storage errors
  }
  return createClientSeedState();
}

export function saveLocalJobFeedState(state: JobFeedStatePayload): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(JOBFEED_LOCAL_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore quota errors
  }
}

export async function getActiveAuthHeaders(adminSessionToken?: string | null): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const fbUser = auth.currentUser;
    if (fbUser) {
      const idToken = await fbUser.getIdToken();
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
        return headers;
      }
    }
  } catch {
    // ignore Firebase token errors and fall back to adminSessionToken
  }
  if (adminSessionToken) {
    headers.Authorization = `Bearer ${adminSessionToken}`;
  }
  return headers;
}

export async function fetchJobFeedAuthConfig(): Promise<{
  adminEmail: string;
  geminiConfigured: boolean;
}> {
  try {
    const res = await fetch('/api/jobfeed/auth/config');
    if (res.ok) {
      const data = await res.json();
      return {
        adminEmail: data.adminEmail || 'info@natureislecareers.com',
        geminiConfigured: Boolean(data.geminiConfigured),
      };
    }
  } catch {
    // ignore
  }
  return { adminEmail: 'info@natureislecareers.com', geminiConfigured: false };
}

export async function signInJobFeedWithGoogle(expectedAdminEmail: string): Promise<JobFeedAuthStatus> {
  const cred = await signInWithPopup(auth, googleProvider);
  const email = (cred.user.email || '').trim().toLowerCase();
  const normalizedTarget = expectedAdminEmail.trim().toLowerCase();

  if (!cred.user.emailVerified || email !== normalizedTarget) {
    await signOutFromFirebase();
    throw new Error(
      `Access restricted to configured ADMIN_EMAIL (${normalizedTarget}). Signed-in account (${email || 'unknown'}) is not authorized.`
    );
  }

  return {
    adminEmail: normalizedTarget,
    authenticated: true,
    authMethod: 'google',
    signedInEmail: email,
  };
}

export async function syncJobFeedStateToFirestore(state: JobFeedStatePayload): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  try {
    const settingsRef = doc(db, 'jobfeedSettings', 'default_settings');
    await setDoc(
      settingsRef,
      {
        id: 'default_settings',
        themeMode: state.settings.themeMode,
        brandThemePreset: state.settings.brandThemePreset,
        primaryColorHex: state.settings.primaryColorHex,
        surfaceTintHex: state.settings.surfaceTintHex,
        siteName: state.settings.siteName,
        scheduleEnabled: state.settings.scheduleEnabled,
        scheduleCadence: state.settings.scheduleCadence,
        aiCleanupEnabled: state.settings.aiCleanupEnabled,
        adminUid: fbUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.WRITE, 'jobfeedSettings/default_settings');
    }
  }
}

export async function loadFirestoreActiveJobsFallback(): Promise<JobFeedJobRecord[] | null> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return null;
  try {
    const q = query(
      collection(db, 'jobfeedJobs'),
      where('status', '==', 'active'),
      where('flagged', '==', false),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs.map((d) => d.data() as JobFeedJobRecord);
  } catch {
    return null;
  }
}

export const ADAPTER_CATALOG: Array<{
  type: SourceAdapterType;
  label: string;
  category: 'Company Board' | 'Licensed API' | 'Feed / File' | 'Permissioned' | 'Manual';
  termsUrl: string;
  attributionDefault: string;
  summary: string;
}> = [
  {
    type: 'greenhouse',
    label: 'Greenhouse Public Board',
    category: 'Company Board',
    termsUrl: 'https://developers.greenhouse.io/job-board.html',
    attributionDefault: 'Powered by Greenhouse Public Job Board API',
    summary: 'Paste a company board token (e.g. stripe, airbnb, waitukubuli) to fetch open jobs.',
  },
  {
    type: 'lever',
    label: 'Lever Public Postings',
    category: 'Company Board',
    termsUrl: 'https://hire.lever.co/developer/documentation',
    attributionDefault: 'Lever Public Postings API',
    summary: 'Enter a company Lever slug to retrieve published open positions.',
  },
  {
    type: 'ashby',
    label: 'Ashby Public Job Board',
    category: 'Company Board',
    termsUrl: 'https://developers.ashbyhq.com/docs/public-job-posting-api',
    attributionDefault: 'Ashby Public Job Board API',
    summary: 'Connect any public Ashby board name to import structured openings.',
  },
  {
    type: 'adzuna',
    label: 'Adzuna Jobs API',
    category: 'Licensed API',
    termsUrl: 'https://developer.adzuna.com/overview',
    attributionDefault: 'Jobs by Adzuna',
    summary: 'Requires your own Adzuna App ID & App Key and mandatory attribution.',
  },
  {
    type: 'usajobs',
    label: 'USAJobs Federal API',
    category: 'Licensed API',
    termsUrl: 'https://developer.usajobs.gov/apirequest/',
    attributionDefault: 'Data provided by USAJOBS.gov',
    summary: 'Requires a registered USAJobs Authorization Key & contact User-Agent.',
  },
  {
    type: 'remotive',
    label: 'Remotive Remote Jobs API',
    category: 'Licensed API',
    termsUrl: 'https://remotive.com/api-documentation',
    attributionDefault: 'Powered by Remotive Remote Jobs API (link-back attribution required)',
    summary: 'Imports vetted remote openings with required source attribution link.',
  },
  {
    type: 'rss',
    label: 'RSS / Atom XML Feed',
    category: 'Feed / File',
    termsUrl: 'https://www.rssboard.org/rss-specification',
    attributionDefault: 'RSS Feed Publisher',
    summary: 'Parse structured RSS 2.0 or Atom feeds using standardized link and item tags.',
  },
  {
    type: 'json',
    label: 'Structured JSON Feed',
    category: 'Feed / File',
    termsUrl: 'https://www.jsonfeed.org/',
    attributionDefault: 'JSON Feed Publisher',
    summary: 'Fetch clean JSON job endpoints returning jobs[], items[], or results[].',
  },
  {
    type: 'csv',
    label: 'CSV / Excel Spreadsheet Upload',
    category: 'Feed / File',
    termsUrl: 'https://tools.ietf.org/html/rfc4180',
    attributionDefault: 'Admin CSV / Spreadsheet Import',
    summary: 'Upload CSV exports and interactively map columns to JobRecord fields.',
  },
  {
    type: 'permissioned',
    label: 'Permissioned Partner Feed (e.g. FirstJobKit)',
    category: 'Permissioned',
    termsUrl: 'https://natureislecareers.com/partner-data-license',
    attributionDefault: 'Used with written partner license',
    summary: 'Locked until written permission is confirmed with granter and approval date.',
  },
  {
    type: 'manual',
    label: 'Manual Single-Job Entry',
    category: 'Manual',
    termsUrl: 'https://natureislecareers.com/terms',
    attributionDefault: 'Manual Admin Submission',
    summary: 'Publish a single vetted job listing directly via form.',
  },
];
