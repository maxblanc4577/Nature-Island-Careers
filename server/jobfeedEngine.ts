import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns/promises';
import net from 'node:net';
import { GoogleGenAI } from '@google/genai';
import {
  JobFeedDashboardStats,
  JobFeedImportRunLog,
  JobFeedJobRecord,
  JobFeedSettings,
  JobFeedSourceConfig,
  SourceAdapterType,
} from '../src/types/jobfeed';
import {
  autoHideExpiredJobs,
  checkSourceSupportNotice,
  computeDedupeHash,
  detectSuspiciousJob,
  normalizeJobLevel,
  normalizeWorkMode,
  sanitizeApplyUrl,
  sanitizeJobHtml,
  stripHtmlToText,
} from '../src/utils/jobfeedSanitizer';

export interface ProviderCredentialsStore {
  adzunaAppId?: string;
  adzunaAppKey?: string;
  usajobsApiKey?: string;
  usajobsUserAgent?: string;
  remotiveApiKey?: string;
}

export interface JobFeedPersistedState {
  sources: JobFeedSourceConfig[];
  jobs: JobFeedJobRecord[];
  logs: JobFeedImportRunLog[];
  settings: JobFeedSettings;
  providerKeys?: ProviderCredentialsStore;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STATE_FILE = path.resolve(DATA_DIR, 'jobfeed-state.json');

// Rate limiter: max 1 request per second per source
const sourceLastRequestAt = new Map<string, number>();

// Response cache (5-minute TTL)
const responseCache = new Map<string, { expiresAt: number; payload: unknown }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

export const DEFAULT_JOBFEED_SETTINGS: JobFeedSettings = {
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

export function createSeedState(): JobFeedPersistedState {
  const now = Date.now();
  const isoNow = new Date(now).toISOString();
  const thirtyDaysLater = new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();

  const sampleSource: JobFeedSourceConfig = {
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

  const sampleJobs: JobFeedJobRecord[] = [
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
        '<p>Build telemetry pipelines and customer dashboards supporting distributed geothermal microgrids across the Caribbean.</p><ul><li>TypeScript, React, and PostgreSQL</li><li>Collaborate with field engineering teams</li></ul>',
      summary:
        'Lead development of distributed geothermal telemetry platforms using TypeScript and React. Fully remote role collaborating with Caribbean clean-energy engineers.',
      applyUrl: 'https://boards.greenhouse.io/waitukubulicleantech/jobs/seed-001',
      source: 'Greenhouse',
      sourceId: sampleSource.id,
      sourceJobId: 'gh_seed_001',
      attribution: 'Source: Greenhouse · Powered by Greenhouse Public Job Board API',
      postedAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
      importedAt: isoNow,
      expiresAt: thirtyDaysLater,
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
      description:
        '<p>Maintain clean commercial datasets, audit SQL reporting pipelines, and publish weekly labor-market intelligence snapshots.</p>',
      summary:
        'Manage analytical reporting pipelines and audit regional market datasets in a hybrid Kingston schedule.',
      applyUrl: 'https://remotive.com/remote-jobs/data/sample-data-ops-002',
      source: 'Remotive',
      sourceJobId: 'rem_seed_002',
      attribution: 'Source: Remotive · Attribution required per Remotive API Terms',
      postedAt: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString(),
      importedAt: isoNow,
      expiresAt: thirtyDaysLater,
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
      description:
        '<p>Support automated CI/CD releases, container observability, and incident response runbooks alongside senior infrastructure engineers.</p>',
      summary:
        'Assist senior infrastructure engineers with CI/CD automation and observability systems in an on-site Toronto role.',
      applyUrl: 'https://jobs.lever.co/atlanticgridlabs/sample-cloud-003',
      source: 'Lever',
      sourceJobId: 'lev_seed_003',
      attribution: 'Source: Lever Public Postings API',
      postedAt: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString(),
      importedAt: isoNow,
      expiresAt: thirtyDaysLater,
      status: 'active',
      visaSponsorship: false,
      flagged: false,
      dedupeHash: computeDedupeHash('Junior Cloud Infrastructure Associate', 'Atlantic Grid Labs', 'Toronto, ON'),
    },
  ];

  const sampleLog: JobFeedImportRunLog = {
    id: 'log_seed_initial',
    sourceId: sampleSource.id,
    sourceName: sampleSource.name,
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
    sources: [sampleSource],
    jobs: sampleJobs,
    logs: [sampleLog],
    settings: { ...DEFAULT_JOBFEED_SETTINGS },
    providerKeys: {},
  };
}

let state: JobFeedPersistedState = loadStateFromDisk();

function loadStateFromDisk(): JobFeedPersistedState {
  try {
    if (!STATE_FILE.startsWith(DATA_DIR + path.sep)) return createSeedState();
    if (!fs.existsSync(STATE_FILE)) return createSeedState();
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as JobFeedPersistedState;
    if (parsed && Array.isArray(parsed.jobs) && Array.isArray(parsed.sources)) {
      const { jobs } = autoHideExpiredJobs(parsed.jobs);
      return {
        sources: parsed.sources,
        jobs,
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        settings: { ...DEFAULT_JOBFEED_SETTINGS, ...(parsed.settings || {}) },
        providerKeys: parsed.providerKeys || {},
      };
    }
  } catch {
    // ignore read errors
  }
  return createSeedState();
}

export function persistState(): void {
  try {
    if (!STATE_FILE.startsWith(DATA_DIR + path.sep)) return;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    // Strip any provider secrets before writing or write safely to .data (not public web root)
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // ignore in read-only env
  }
}

export function getPublicJobFeedState() {
  const autoHidden = autoHideExpiredJobs(state.jobs);
  if (autoHidden.hiddenCount > 0) {
    state.jobs = autoHidden.jobs;
    persistState();
  }

  const sanitizedSources = state.sources.map((s) => ({
    ...s,
    hasApiKeyConfigured: hasCredentialsForSource(s.type),
    jobCount: state.jobs.filter((j) => j.sourceId === s.id || j.source === s.name).length,
  }));

  return {
    sources: sanitizedSources,
    jobs: state.jobs,
    logs: state.logs,
    settings: state.settings,
    stats: computeDashboardStats(),
  };
}

export function hasCredentialsForSource(type: SourceAdapterType): boolean {
  const p = state.providerKeys || {};
  if (type === 'adzuna') {
    return Boolean((process.env.ADZUNA_APP_ID || p.adzunaAppId) && (process.env.ADZUNA_APP_KEY || p.adzunaAppKey));
  }
  if (type === 'usajobs') {
    return Boolean(process.env.USAJOBS_API_KEY || p.usajobsApiKey);
  }
  if (type === 'remotive') {
    return true; // Remotive has a public remote-jobs endpoint, with optional key override
  }
  return true;
}

export function computeDashboardStats(): JobFeedDashboardStats {
  const activeJobs = state.jobs.filter((j) => j.status === 'active' && !j.flagged);
  const flaggedJobsCount = state.jobs.filter((j) => Boolean(j.flagged)).length;
  const expiredJobsCount = state.jobs.filter((j) => j.status === 'expired').length;
  const hiddenJobsCount = state.jobs.filter((j) => j.status === 'hidden').length;

  const sourceMap = new Map<string, { count: number; activeCount: number }>();
  const countryMap = new Map<string, number>();
  const fieldMap = new Map<string, number>();

  for (const job of state.jobs) {
    const src = job.source || 'Unknown';
    const prev = sourceMap.get(src) || { count: 0, activeCount: 0 };
    prev.count += 1;
    if (job.status === 'active' && !job.flagged) prev.activeCount += 1;
    sourceMap.set(src, prev);

    if (job.status === 'active' && !job.flagged) {
      const c = job.country || 'Unspecified';
      countryMap.set(c, (countryMap.get(c) || 0) + 1);
      const f = job.field || 'General';
      fieldMap.set(f, (fieldMap.get(f) || 0) + 1);
    }
  }

  const jobsPerSource = Array.from(sourceMap.entries())
    .map(([source, counts]) => ({ source, ...counts }))
    .sort((a, b) => b.count - a.count);

  const topCountries = Array.from(countryMap.entries())
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const topFields = Array.from(fieldMap.entries())
    .map(([field, count]) => ({ field, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const recentErrors = state.logs
    .filter((l) => l.errors && l.errors.length > 0)
    .slice(0, 5)
    .map((l) => ({
      logId: l.id,
      sourceName: l.sourceName,
      finishedAt: l.finishedAt,
      errors: l.errors,
    }));

  return {
    totalActiveJobs: activeJobs.length,
    totalJobs: state.jobs.length,
    flaggedJobsCount,
    expiredJobsCount,
    hiddenJobsCount,
    jobsPerSource,
    topCountries,
    topFields,
    lastRun: state.logs[0] || null,
    recentErrors,
  };
}

// SSRF protection for admin-provided feed URLs
function isPrivateIpAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 127 || parts[0] === 10 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    return (
      normalized === '::1' ||
      normalized === '::' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80')
    );
  }
  return true;
}

export async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL provided.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only HTTP/HTTPS URLs are permitted.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error('Internal or loopback hostnames are blocked for security.');
  }

  if (net.isIP(hostname) && isPrivateIpAddress(hostname)) {
    throw new Error('Private IP addresses are blocked for security.');
  }

  try {
    const lookupResults = await dns.lookup(hostname, { all: true });
    for (const entry of lookupResults) {
      if (isPrivateIpAddress(entry.address)) {
        throw new Error('Resolved destination IP is in a restricted private network range.');
      }
    }
  } catch (err: any) {
    if (err?.message?.includes('restricted')) throw err;
    // Allow adapter hostnames when offline/sandboxed DNS fails; fetch will surface the error cleanly
  }

  return parsed;
}

async function enforceRateLimit(rateKey: string): Promise<void> {
  const last = sourceLastRequestAt.get(rateKey) || 0;
  const elapsed = Date.now() - last;
  if (elapsed < 1000) {
    await new Promise((resolve) => setTimeout(resolve, 1000 - elapsed));
  }
  sourceLastRequestAt.set(rateKey, Date.now());
}

async function fetchWithRetryAndCache(
  cacheKey: string,
  rateKey: string,
  url: string,
  init: RequestInit = {},
  bypassCache = false
): Promise<{ status: number; contentType: string; bodyText: string }> {
  if (!bypassCache) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.payload as { status: number; contentType: string; bodyText: string };
    }
  }

  await enforceRateLimit(rateKey);

  let lastError: Error | null = null;
  const delays = [0, 350, 900];
  for (let attempt = 0; attempt < delays.length; attempt++) {
    if (delays[attempt] > 0) {
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: 'application/json, application/xml, application/rss+xml, text/xml, */*',
          ...(init.headers || {}),
        },
      });
      clearTimeout(timeout);
      const bodyText = await response.text();
      if (response.status >= 500 || response.status === 429) {
        lastError = new Error(`Upstream HTTP ${response.status}`);
        continue;
      }
      const result = {
        status: response.status,
        contentType: response.headers.get('content-type') || '',
        bodyText,
      };
      if (response.ok) {
        responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload: result });
      }
      return result;
    } catch (err: any) {
      clearTimeout(timeout);
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError || new Error('Failed to fetch external job source');
}

function normalizeBoardToken(input: string): string {
  const cleaned = String(input || '').trim();
  // Allow full Greenhouse/Lever/Ashby URL or plain company slug
  const urlMatch = cleaned.match(/([a-zA-Z0-9_-]+)\/?$/);
  const token = (cleaned.includes('/') && urlMatch ? urlMatch[1] : cleaned)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  return token;
}

function buildNormalizedJob(
  partial: Partial<JobFeedJobRecord> & {
    title: string;
    company: string;
    applyUrl: string;
    source: string;
    sourceJobId: string;
  }
): JobFeedJobRecord {
  const nowIso = new Date().toISOString();
  const expiresIso =
    partial.expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const cleanTitle = partial.title.trim().slice(0, 200);
  const cleanCompany = partial.company.trim().slice(0, 160);
  const cleanLocation = (partial.location || '').trim().slice(0, 160);
  const cleanDescription = sanitizeJobHtml(partial.description || '');
  const safeApplyUrl = sanitizeApplyUrl(partial.applyUrl) || 'https://example.com';
  const flagCheck = detectSuspiciousJob(cleanTitle, cleanDescription, safeApplyUrl);
  const dedupeHash = computeDedupeHash(cleanTitle, cleanCompany, cleanLocation);

  return {
    id: partial.id || `jf_${computeDedupeHash(partial.sourceJobId, partial.source, cleanCompany)}`,
    title: cleanTitle,
    company: cleanCompany,
    companyLogoUrl: partial.companyLogoUrl ? sanitizeApplyUrl(partial.companyLogoUrl) || undefined : undefined,
    location: cleanLocation,
    country: (partial.country || '').trim().slice(0, 100),
    workMode: partial.workMode ?? normalizeWorkMode(`${cleanTitle} ${cleanLocation} ${stripHtmlToText(cleanDescription)}`),
    level: partial.level ?? normalizeJobLevel(cleanTitle),
    field: (partial.field || '').trim().slice(0, 120),
    salaryMin: partial.salaryMin ?? null,
    salaryMax: partial.salaryMax ?? null,
    salaryCurrency: partial.salaryCurrency || undefined,
    description: cleanDescription,
    summary: partial.summary || undefined,
    applyUrl: safeApplyUrl,
    source: partial.source,
    sourceId: partial.sourceId,
    sourceJobId: String(partial.sourceJobId).slice(0, 200),
    attribution: partial.attribution || `Source: ${partial.source}`,
    postedAt: partial.postedAt || nowIso,
    importedAt: nowIso,
    expiresAt: expiresIso,
    status: flagCheck.flagged ? 'hidden' : partial.status || 'active',
    visaSponsorship: partial.visaSponsorship ?? null,
    flagged: flagCheck.flagged,
    flagReason: flagCheck.reason,
    dedupeHash,
    aiCleaned: partial.aiCleaned,
  };
}

function parseRssOrAtomXml(xmlText: string, source: JobFeedSourceConfig): JobFeedJobRecord[] {
  const items: JobFeedJobRecord[] = [];
  const itemMatches = xmlText.match(/<(item|entry)\b[^>]*>[\s\S]*?<\/\1>/gi) || [];

  const extractTag = (block: string, tag: string): string => {
    const cdataRe = new RegExp(`<${tag}[^>]*>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*<\\/${tag}>`, 'i');
    const cdataHit = block.match(cdataRe);
    if (cdataHit?.[1]) return cdataHit[1].trim();
    const plainRe = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
    const plainHit = block.match(plainRe);
    return plainHit?.[1]?.trim() || '';
  };

  for (let i = 0; i < Math.min(itemMatches.length, 100); i++) {
    const block = itemMatches[i];
    const title = stripHtmlToText(extractTag(block, 'title'));
    const linkTag = extractTag(block, 'link');
    const linkHrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
    const applyUrl = sanitizeApplyUrl(linkTag || linkHrefMatch?.[1] || '');
    const company = stripHtmlToText(extractTag(block, 'author') || extractTag(block, 'company')) || source.name;
    const description = extractTag(block, 'description') || extractTag(block, 'content') || extractTag(block, 'summary');
    const guid = stripHtmlToText(extractTag(block, 'guid') || extractTag(block, 'id')) || applyUrl || `rss_${i}`;
    const pubDate = extractTag(block, 'pubDate') || extractTag(block, 'updated');
    const location = stripHtmlToText(extractTag(block, 'location') || '');

    if (!title || !applyUrl) continue;
    items.push(
      buildNormalizedJob({
        title,
        company,
        location,
        country: source.country || '',
        description,
        applyUrl,
        source: source.name,
        sourceId: source.id,
        sourceJobId: guid,
        postedAt: pubDate && !Number.isNaN(Date.parse(pubDate)) ? new Date(pubDate).toISOString() : undefined,
        attribution: `Source: ${source.name}${source.attributionText ? ` · ${source.attributionText}` : ''}`,
      })
    );
  }
  return items;
}

export async function runGeminiJobCleanup(
  aiClient: GoogleGenAI | null,
  job: Pick<JobFeedJobRecord, 'title' | 'description' | 'location' | 'workMode' | 'level' | 'field'>
): Promise<{
  field?: string;
  level?: JobFeedJobRecord['level'];
  workMode?: JobFeedJobRecord['workMode'];
  summary?: string;
  usedGemini: boolean;
}> {
  const plainText = stripHtmlToText(job.description).slice(0, 2200);
  const heuristicResult = {
    field: job.field || 'Technology & Operations',
    level: job.level || normalizeJobLevel(job.title) || 'Mid',
    workMode: job.workMode || normalizeWorkMode(`${job.title} ${job.location} ${plainText}`),
    summary: plainText
      ? `${plainText.split(/[.!?]/).filter(Boolean).slice(0, 2).join('. ').trim()}.`.replace(/\.\.$/, '.')
      : '',
    usedGemini: false,
  };

  if (!aiClient) {
    return heuristicResult;
  }

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Analyze this job posting strictly for classification and a concise 2-sentence summary.
CRITICAL RULES:
- Never invent salary, location, country, or company details. If unknown, leave empty "".
- level must be one of: "Internship", "Entry level", "Mid", "Senior", "Lead", or "".
- workMode must be one of: "remote", "hybrid", "on-site", or "".
- summary must be 1 to 2 neutral sentences summarizing ONLY stated facts.

Title: ${job.title}
Stated Location: ${job.location || 'Not stated'}
Description:
${plainText}

Respond strictly in valid JSON:
{
  "field": "string",
  "level": "Internship | Entry level | Mid | Senior | Lead | ",
  "workMode": "remote | hybrid | on-site | ",
  "summary": "string"
}`,
            },
          ],
        },
      ],
      config: {
        temperature: 0.2,
        maxOutputTokens: 320,
      },
    });

    const raw = (response.text || '').replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(raw);
    const validLevels = new Set(['Internship', 'Entry level', 'Mid', 'Senior', 'Lead', '']);
    const validModes = new Set(['remote', 'hybrid', 'on-site', '']);
    return {
      field: typeof parsed.field === 'string' && parsed.field.trim() ? parsed.field.trim().slice(0, 100) : heuristicResult.field,
      level: validLevels.has(parsed.level) ? parsed.level : heuristicResult.level,
      workMode: validModes.has(parsed.workMode) ? parsed.workMode : heuristicResult.workMode,
      summary: typeof parsed.summary === 'string' ? parsed.summary.trim().slice(0, 600) : heuristicResult.summary,
      usedGemini: true,
    };
  } catch {
    return heuristicResult;
  }
}

async function fetchJobsFromSourceAdapter(source: JobFeedSourceConfig, bypassCache = false): Promise<JobFeedJobRecord[]> {
  if (source.type === 'manual' || source.type === 'csv') {
    return state.jobs.filter((j) => j.sourceId === source.id);
  }

  const supportCheck = checkSourceSupportNotice(source.feedUrl || source.companyOrToken || source.name, source.type);
  if (!supportCheck.supported) {
    throw new Error(supportCheck.message || 'Not supported.');
  }

  if (source.type === 'permissioned') {
    if (
      !source.permission?.granted ||
      !source.permission.grantedBy?.trim() ||
      !source.permission.grantedDate?.trim()
    ) {
      throw new Error(
        'Written permission confirmation, granter name, and approval date are required before importing a permissioned feed.'
      );
    }
  }

  const rateKey = `${source.type}:${source.id}`;

  if (source.type === 'greenhouse') {
    const token = normalizeBoardToken(source.companyOrToken || '');
    if (!token) throw new Error('Greenhouse company board token is required.');
    const endpoint = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs?content=true`;
    const res = await fetchWithRetryAndCache(`gh:${token}`, rateKey, endpoint, {}, bypassCache);
    if (res.status >= 400) throw new Error(`Greenhouse API returned HTTP ${res.status} for token "${token}".`);
    const data = JSON.parse(res.bodyText);
    const list = Array.isArray(data?.jobs) ? data.jobs : [];
    return list.slice(0, 100).map((item: any) =>
      buildNormalizedJob({
        title: String(item.title || 'Untitled Role'),
        company: source.name || token,
        location: item.location?.name || '',
        country: '',
        description: String(item.content || ''),
        applyUrl: String(item.absolute_url || ''),
        source: `Greenhouse · ${source.name}`,
        sourceId: source.id,
        sourceJobId: String(item.id || ''),
        postedAt: item.updated_at || undefined,
        attribution: `Source: ${source.name} (${source.attributionText || 'Greenhouse Public Job Board API'})`,
      })
    );
  }

  if (source.type === 'lever') {
    const token = normalizeBoardToken(source.companyOrToken || '');
    if (!token) throw new Error('Lever company slug is required.');
    const endpoint = `https://api.lever.co/v0/postings/${encodeURIComponent(token)}?mode=json`;
    const res = await fetchWithRetryAndCache(`lever:${token}`, rateKey, endpoint, {}, bypassCache);
    if (res.status >= 400) throw new Error(`Lever API returned HTTP ${res.status} for "${token}".`);
    const list = JSON.parse(res.bodyText);
    if (!Array.isArray(list)) return [];
    return list.slice(0, 100).map((item: any) =>
      buildNormalizedJob({
        title: String(item.text || 'Untitled Role'),
        company: source.name || token,
        location: item.categories?.location || '',
        country: '',
        workMode: normalizeWorkMode(item.workplaceType || item.categories?.location || ''),
        field: item.categories?.team || item.categories?.department || '',
        description: String(item.description || item.descriptionPlain || ''),
        applyUrl: String(item.hostedUrl || item.applyUrl || ''),
        source: `Lever · ${source.name}`,
        sourceId: source.id,
        sourceJobId: String(item.id || ''),
        postedAt: item.createdAt ? new Date(item.createdAt).toISOString() : undefined,
        attribution: `Source: ${source.name} (${source.attributionText || 'Lever Postings API'})`,
      })
    );
  }

  if (source.type === 'ashby') {
    const token = normalizeBoardToken(source.companyOrToken || '');
    if (!token) throw new Error('Ashby job board name is required.');
    const endpoint = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(token)}`;
    const res = await fetchWithRetryAndCache(`ashby:${token}`, rateKey, endpoint, {}, bypassCache);
    if (res.status >= 400) throw new Error(`Ashby API returned HTTP ${res.status} for "${token}".`);
    const data = JSON.parse(res.bodyText);
    const list = Array.isArray(data?.jobs) ? data.jobs : [];
    return list.slice(0, 100).map((item: any) =>
      buildNormalizedJob({
        title: String(item.title || 'Untitled Role'),
        company: source.name || token,
        location: item.location || '',
        country: item.address?.postalAddress?.addressCountry || '',
        workMode: item.isRemote ? 'remote' : normalizeWorkMode(item.workplaceType || item.location),
        field: item.department || item.team || '',
        description: String(item.descriptionHtml || item.descriptionPlain || ''),
        applyUrl: String(item.jobUrl || item.applyUrl || ''),
        source: `Ashby · ${source.name}`,
        sourceId: source.id,
        sourceJobId: String(item.id || item.jobUrl || ''),
        postedAt: item.publishedAt || undefined,
        attribution: `Source: ${source.name} (${source.attributionText || 'Ashby Job Board API'})`,
      })
    );
  }

  if (source.type === 'remotive') {
    const endpoint = 'https://remotive.com/api/remote-jobs?limit=25';
    const res = await fetchWithRetryAndCache('remotive:latest', rateKey, endpoint, {}, bypassCache);
    if (res.status >= 400) throw new Error(`Remotive API returned HTTP ${res.status}.`);
    const data = JSON.parse(res.bodyText);
    const list = Array.isArray(data?.jobs) ? data.jobs : [];
    return list.slice(0, 40).map((item: any) =>
      buildNormalizedJob({
        title: String(item.title || 'Remote Role'),
        company: String(item.company_name || 'Remotive Employer'),
        companyLogoUrl: item.company_logo || undefined,
        location: item.candidate_required_location || 'Worldwide',
        country: item.candidate_required_location || '',
        workMode: 'remote',
        field: item.category || '',
        description: String(item.description || ''),
        applyUrl: String(item.url || ''),
        source: 'Remotive',
        sourceId: source.id,
        sourceJobId: `remotive_${item.id}`,
        postedAt: item.publication_date || undefined,
        attribution: `Source: Remotive · ${source.attributionText}`,
      })
    );
  }

  if (source.type === 'adzuna') {
    const appId = process.env.ADZUNA_APP_ID || state.providerKeys?.adzunaAppId;
    const appKey = process.env.ADZUNA_APP_KEY || state.providerKeys?.adzunaAppKey;
    if (!appId || !appKey) {
      throw new Error('Adzuna API credentials missing. Configure Adzuna App ID and App Key in Sources or server env.');
    }
    const cc = (source.country || 'us').toLowerCase().slice(0, 2);
    const endpoint = `https://api.adzuna.com/v1/api/jobs/${encodeURIComponent(cc)}/search/1?app_id=${encodeURIComponent(appId)}&app_key=${encodeURIComponent(appKey)}&results_per_page=25`;
    const res = await fetchWithRetryAndCache(`adzuna:${cc}`, rateKey, endpoint, {}, bypassCache);
    if (res.status >= 400) throw new Error(`Adzuna API returned HTTP ${res.status}.`);
    const data = JSON.parse(res.bodyText);
    const list = Array.isArray(data?.results) ? data.results : [];
    return list.map((item: any) =>
      buildNormalizedJob({
        title: stripHtmlToText(String(item.title || 'Untitled')),
        company: String(item.company?.display_name || 'Employer via Adzuna'),
        location: item.location?.display_name || '',
        country: cc.toUpperCase(),
        field: item.category?.label || '',
        salaryMin: typeof item.salary_min === 'number' ? item.salary_min : null,
        salaryMax: typeof item.salary_max === 'number' ? item.salary_max : null,
        description: String(item.description || ''),
        applyUrl: String(item.redirect_url || ''),
        source: 'Adzuna',
        sourceId: source.id,
        sourceJobId: `adzuna_${item.id}`,
        postedAt: item.created || undefined,
        attribution: `Source: Adzuna · ${source.attributionText}`,
      })
    );
  }

  if (source.type === 'usajobs') {
    const apiKey = process.env.USAJOBS_API_KEY || state.providerKeys?.usajobsApiKey;
    const ua = process.env.USAJOBS_USER_AGENT || state.providerKeys?.usajobsUserAgent || 'JobFeedImporter/1.0';
    if (!apiKey) {
      throw new Error('USAJobs API key missing. Configure your USAJobs Authorization Key in Sources or server env.');
    }
    const endpoint = 'https://data.usajobs.gov/api/search?ResultsPerPage=25';
    const res = await fetchWithRetryAndCache(
      'usajobs:search',
      rateKey,
      endpoint,
      {
        headers: {
          'Authorization-Key': apiKey,
          'User-Agent': ua,
          Host: 'data.usajobs.gov',
        },
      },
      bypassCache
    );
    if (res.status >= 400) throw new Error(`USAJobs API returned HTTP ${res.status}.`);
    const data = JSON.parse(res.bodyText);
    const items = data?.SearchResult?.SearchResultItems || [];
    return items.map((entry: any) => {
      const m = entry.MatchedObjectDescriptor || {};
      const rem = Array.isArray(m.PositionRemuneration) ? m.PositionRemuneration[0] : null;
      return buildNormalizedJob({
        title: String(m.PositionTitle || 'Federal Position'),
        company: String(m.OrganizationName || 'U.S. Federal Agency'),
        location: m.PositionLocationDisplay || '',
        country: 'United States',
        salaryMin: rem?.MinimumRange ? Number(rem.MinimumRange) : null,
        salaryMax: rem?.MaximumRange ? Number(rem.MaximumRange) : null,
        salaryCurrency: 'USD',
        field: m.JobCategory?.[0]?.Name || 'Public Sector',
        description: String(m.QualificationSummary || m.UserArea?.Details?.JobSummary || ''),
        applyUrl: String(m.ApplyURI?.[0] || m.PositionURI || ''),
        source: 'USAJobs',
        sourceId: source.id,
        sourceJobId: `usajobs_${entry.MatchedObjectId}`,
        postedAt: m.PublicationStartDate || undefined,
        expiresAt: m.ApplicationCloseDate || undefined,
        attribution: `Source: USAJobs · ${source.attributionText}`,
      });
    });
  }

  if (source.type === 'rss' || source.type === 'json' || source.type === 'permissioned') {
    if (!source.feedUrl) {
      throw new Error('Feed URL is required.');
    }
    const validatedUrl = await assertSafeExternalUrl(source.feedUrl);
    const res = await fetchWithRetryAndCache(`feed:${validatedUrl.toString()}`, rateKey, validatedUrl.toString(), {}, bypassCache);
    if (res.status >= 400) {
      throw new Error(`Feed endpoint returned HTTP ${res.status}.`);
    }
    const trimmed = res.bodyText.trim();
    if (trimmed.startsWith('<')) {
      return parseRssOrAtomXml(trimmed, source);
    }
    const parsed = JSON.parse(trimmed);
    const rawList = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.jobs)
        ? parsed.jobs
        : Array.isArray(parsed?.items)
          ? parsed.items
          : Array.isArray(parsed?.results)
            ? parsed.results
            : [];
    return rawList.slice(0, 100).map((item: any, idx: number) =>
      buildNormalizedJob({
        title: String(item.title || item.role || 'Untitled Job'),
        company: String(item.company || item.company_name || source.name),
        location: String(item.location || ''),
        country: String(item.country || source.country || ''),
        workMode: normalizeWorkMode(item.workMode || item.location || ''),
        level: normalizeJobLevel(item.level || item.title || ''),
        field: String(item.field || item.category || ''),
        salaryMin: typeof item.salaryMin === 'number' ? item.salaryMin : null,
        salaryMax: typeof item.salaryMax === 'number' ? item.salaryMax : null,
        salaryCurrency: item.salaryCurrency ? String(item.salaryCurrency) : undefined,
        description: String(item.description || item.summary || ''),
        applyUrl: String(item.applyUrl || item.url || item.link || ''),
        source: source.name,
        sourceId: source.id,
        sourceJobId: String(item.id || item.sourceJobId || `${source.id}_${idx}`),
        postedAt: item.postedAt || undefined,
        attribution: `Source: ${source.name}${source.attributionText ? ` · ${source.attributionText}` : ''}`,
      })
    );
  }

  return [];
}

export function mergeImportedJobsForSource(
  source: JobFeedSourceConfig,
  incomingJobs: JobFeedJobRecord[]
): { newCount: number; updatedCount: number; expiredCount: number; flaggedCount: number } {
  const nowIso = new Date().toISOString();
  const existingBySourceId = new Map<string, number>();
  const existingByDedupe = new Map<string, number>();

  state.jobs.forEach((j, idx) => {
    existingBySourceId.set(`${j.source}::${j.sourceJobId}`, idx);
    if (j.dedupeHash) existingByDedupe.set(j.dedupeHash, idx);
  });

  const seenKeys = new Set<string>();
  let newCount = 0;
  let updatedCount = 0;
  let flaggedCount = 0;

  for (const job of incomingJobs) {
    const srcKey = `${job.source}::${job.sourceJobId}`;
    seenKeys.add(srcKey);
    if (job.dedupeHash) seenKeys.add(job.dedupeHash);
    if (job.flagged) flaggedCount += 1;

    const matchIdx =
      existingBySourceId.get(srcKey) ??
      (job.dedupeHash ? existingByDedupe.get(job.dedupeHash) : undefined);

    if (matchIdx !== undefined) {
      const existing = state.jobs[matchIdx];
      state.jobs[matchIdx] = {
        ...existing,
        ...job,
        id: existing.id,
        importedAt: nowIso,
        status: existing.status === 'hidden' && existing.flagged ? 'hidden' : job.status,
      };
      updatedCount += 1;
    } else {
      state.jobs.unshift(job);
      existingBySourceId.set(srcKey, 0);
      if (job.dedupeHash) existingByDedupe.set(job.dedupeHash, 0);
      newCount += 1;
    }
  }

  // Mark jobs previously belonging to this source that are no longer returned as expired
  let expiredCount = 0;
  state.jobs = state.jobs.map((job) => {
    if (job.sourceId !== source.id || job.status !== 'active') return job;
    const srcKey = `${job.source}::${job.sourceJobId}`;
    if (!seenKeys.has(srcKey) && !(job.dedupeHash && seenKeys.has(job.dedupeHash))) {
      expiredCount += 1;
      return {
        ...job,
        status: 'expired',
        expiredAt: job.expiredAt || nowIso,
      };
    }
    return job;
  });

  const autoHidden = autoHideExpiredJobs(state.jobs);
  state.jobs = autoHidden.jobs;

  return { newCount, updatedCount, expiredCount, flaggedCount };
}

export async function executeSourceImport(
  sourceId: string,
  aiClient: GoogleGenAI | null,
  retriedFromLogId?: string
): Promise<JobFeedImportRunLog> {
  const sourceIndex = state.sources.findIndex((s) => s.id === sourceId);
  if (sourceIndex === -1) {
    throw new Error('Source not found.');
  }

  const source = state.sources[sourceIndex];
  const startedAt = new Date().toISOString();

  try {
    let fetched = await fetchJobsFromSourceAdapter(source, Boolean(retriedFromLogId));

    if (state.settings.aiCleanupEnabled && fetched.length > 0) {
      const enriched: JobFeedJobRecord[] = [];
      for (const job of fetched.slice(0, 15)) {
        const aiMeta = await runGeminiJobCleanup(aiClient, job);
        enriched.push({
          ...job,
          field: aiMeta.field || job.field,
          level: aiMeta.level || job.level,
          workMode: aiMeta.workMode || job.workMode,
          summary: aiMeta.summary || job.summary,
          aiCleaned: aiMeta.usedGemini,
        });
      }
      fetched = [...enriched, ...fetched.slice(15)];
    }

    const counts = mergeImportedJobsForSource(source, fetched);
    const finishedAt = new Date().toISOString();

    state.sources[sourceIndex] = {
      ...source,
      lastRunAt: finishedAt,
      lastRunStatus: 'success',
      lastError: undefined,
      updatedAt: finishedAt,
    };

    const log: JobFeedImportRunLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceType: source.type,
      startedAt,
      finishedAt,
      status: 'success',
      jobsFound: fetched.length,
      newCount: counts.newCount,
      updatedCount: counts.updatedCount,
      expiredCount: counts.expiredCount,
      flaggedCount: counts.flaggedCount,
      errors: [],
      retriedFromLogId,
    };

    state.logs = [log, ...state.logs].slice(0, 100);
    persistState();
    return log;
  } catch (err: any) {
    const finishedAt = new Date().toISOString();
    const errorMsg = err instanceof Error ? err.message : String(err);

    state.sources[sourceIndex] = {
      ...source,
      lastRunAt: finishedAt,
      lastRunStatus: 'error',
      lastError: errorMsg,
      updatedAt: finishedAt,
    };

    const log: JobFeedImportRunLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceType: source.type,
      startedAt,
      finishedAt,
      status: 'error',
      jobsFound: 0,
      newCount: 0,
      updatedCount: 0,
      expiredCount: 0,
      flaggedCount: 0,
      errors: [errorMsg],
      retriedFromLogId,
    };

    state.logs = [log, ...state.logs].slice(0, 100);
    persistState();
    return log;
  }
}

export async function testSourceConnection(sourceId: string): Promise<{ ok: boolean; count: number; message: string }> {
  const source = state.sources.find((s) => s.id === sourceId);
  if (!source) return { ok: false, count: 0, message: 'Source configuration not found.' };
  try {
    const jobs = await fetchJobsFromSourceAdapter(source, true);
    return {
      ok: true,
      count: jobs.length,
      message: `Connection verified. Endpoint returned ${jobs.length} normalized listing${jobs.length === 1 ? '' : 's'}.`,
    };
  } catch (err: any) {
    return {
      ok: false,
      count: 0,
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

export function upsertSource(input: Partial<JobFeedSourceConfig> & { providerCredentials?: ProviderCredentialsStore }): JobFeedSourceConfig {
  const nowIso = new Date().toISOString();
  const support = checkSourceSupportNotice(input.feedUrl || input.companyOrToken || input.name || '', input.type);
  if (!support.supported) {
    throw new Error(support.message || 'Not supported.');
  }

  if (input.providerCredentials) {
    state.providerKeys = {
      ...(state.providerKeys || {}),
      ...Object.fromEntries(
        Object.entries(input.providerCredentials).filter(([, v]) => typeof v === 'string' && v.trim().length > 0)
      ),
    };
  }

  if (input.id) {
    const idx = state.sources.findIndex((s) => s.id === input.id);
    if (idx !== -1) {
      const updated: JobFeedSourceConfig = {
        ...state.sources[idx],
        ...input,
        id: state.sources[idx].id,
        updatedAt: nowIso,
      };
      delete (updated as any).providerCredentials;
      state.sources[idx] = updated;
      persistState();
      return updated;
    }
  }

  const created: JobFeedSourceConfig = {
    id: `src_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: (input.name || 'New Job Source').trim().slice(0, 140),
    type: input.type || 'greenhouse',
    enabled: input.enabled ?? true,
    companyOrToken: input.companyOrToken?.trim(),
    feedUrl: input.feedUrl?.trim(),
    country: input.country?.trim(),
    termsUrl: input.termsUrl?.trim() || 'https://developers.greenhouse.io/job-board.html',
    attributionText: input.attributionText?.trim() || 'Permitted API / Feed Source',
    permission: input.permission,
    columnMapping: input.columnMapping,
    lastRunStatus: 'idle',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  state.sources.unshift(created);
  persistState();
  return created;
}

export function deleteSource(sourceId: string): boolean {
  const before = state.sources.length;
  state.sources = state.sources.filter((s) => s.id !== sourceId);
  if (state.sources.length !== before) {
    persistState();
    return true;
  }
  return false;
}

export function createManualJob(input: Partial<JobFeedJobRecord>): JobFeedJobRecord {
  if (!input.title || !input.company || !input.applyUrl) {
    throw new Error('Title, company, and original Apply URL are required.');
  }
  const created = buildNormalizedJob({
    title: input.title,
    company: input.company,
    companyLogoUrl: input.companyLogoUrl,
    location: input.location || '',
    country: input.country || '',
    workMode: input.workMode,
    level: input.level,
    field: input.field || '',
    salaryMin: input.salaryMin ?? null,
    salaryMax: input.salaryMax ?? null,
    salaryCurrency: input.salaryCurrency,
    description: input.description || '',
    summary: input.summary,
    applyUrl: input.applyUrl,
    source: input.source || 'Manual Entry',
    sourceId: 'src_manual',
    sourceJobId: input.sourceJobId || `manual_${Date.now()}`,
    postedAt: input.postedAt,
    expiresAt: input.expiresAt,
    visaSponsorship: input.visaSponsorship ?? null,
    attribution: `Source: ${input.source || 'Manual Admin Entry'}`,
  });

  state.jobs.unshift(created);
  const nowIso = new Date().toISOString();
  state.logs.unshift({
    id: `log_${Date.now()}_manual`,
    sourceId: 'src_manual',
    sourceName: 'Manual Entry Form',
    sourceType: 'manual',
    startedAt: nowIso,
    finishedAt: nowIso,
    status: 'success',
    jobsFound: 1,
    newCount: 1,
    updatedCount: 0,
    expiredCount: 0,
    flaggedCount: created.flagged ? 1 : 0,
    errors: [],
  });
  persistState();
  return created;
}

export function ingestUploadedJobs(
  jobs: Partial<JobFeedJobRecord>[],
  sourceName: string
): { log: JobFeedImportRunLog; inserted: number } {
  const source = upsertSource({
    name: sourceName || 'CSV / Feed Upload',
    type: 'csv',
    enabled: true,
    termsUrl: 'https://natureislecareers.com/terms',
    attributionText: `Uploaded by Admin (${sourceName || 'CSV'})`,
  });

  const normalized = jobs
    .filter((j) => j.title && j.company && j.applyUrl)
    .map((j, idx) =>
      buildNormalizedJob({
        title: String(j.title),
        company: String(j.company),
        companyLogoUrl: j.companyLogoUrl,
        location: j.location || '',
        country: j.country || '',
        workMode: j.workMode,
        level: j.level,
        field: j.field || '',
        salaryMin: j.salaryMin ?? null,
        salaryMax: j.salaryMax ?? null,
        salaryCurrency: j.salaryCurrency,
        description: j.description || '',
        applyUrl: String(j.applyUrl),
        source: source.name,
        sourceId: source.id,
        sourceJobId: j.sourceJobId || `csv_${Date.now()}_${idx}`,
        postedAt: j.postedAt,
        expiresAt: j.expiresAt,
        visaSponsorship: j.visaSponsorship ?? null,
        attribution: `Source: ${source.name}`,
      })
    );

  const counts = mergeImportedJobsForSource(source, normalized);
  const nowIso = new Date().toISOString();
  const log: JobFeedImportRunLog = {
    id: `log_${Date.now()}_upload`,
    sourceId: source.id,
    sourceName: source.name,
    sourceType: 'csv',
    startedAt: nowIso,
    finishedAt: nowIso,
    status: 'success',
    jobsFound: normalized.length,
    newCount: counts.newCount,
    updatedCount: counts.updatedCount,
    expiredCount: counts.expiredCount,
    flaggedCount: counts.flaggedCount,
    errors: [],
  };
  state.logs = [log, ...state.logs].slice(0, 100);
  persistState();
  return { log, inserted: counts.newCount };
}

export function updateJobRecord(jobId: string, patch: Partial<JobFeedJobRecord>): JobFeedJobRecord | null {
  const idx = state.jobs.findIndex((j) => j.id === jobId);
  if (idx === -1) return null;
  const current = state.jobs[idx];
  const updated: JobFeedJobRecord = {
    ...current,
    title: patch.title !== undefined ? String(patch.title).trim().slice(0, 200) : current.title,
    company: patch.company !== undefined ? String(patch.company).trim().slice(0, 160) : current.company,
    location: patch.location !== undefined ? String(patch.location).trim().slice(0, 160) : current.location,
    country: patch.country !== undefined ? String(patch.country).trim().slice(0, 100) : current.country,
    workMode: patch.workMode !== undefined ? patch.workMode : current.workMode,
    level: patch.level !== undefined ? patch.level : current.level,
    field: patch.field !== undefined ? String(patch.field).trim().slice(0, 120) : current.field,
    salaryMin: patch.salaryMin !== undefined ? patch.salaryMin : current.salaryMin,
    salaryMax: patch.salaryMax !== undefined ? patch.salaryMax : current.salaryMax,
    salaryCurrency: patch.salaryCurrency !== undefined ? patch.salaryCurrency : current.salaryCurrency,
    description: patch.description !== undefined ? sanitizeJobHtml(patch.description) : current.description,
    summary: patch.summary !== undefined ? String(patch.summary).trim().slice(0, 1000) : current.summary,
    applyUrl: patch.applyUrl !== undefined ? sanitizeApplyUrl(patch.applyUrl) || current.applyUrl : current.applyUrl,
    status: patch.status !== undefined ? patch.status : current.status,
    visaSponsorship: patch.visaSponsorship !== undefined ? patch.visaSponsorship : current.visaSponsorship,
    flagged: patch.flagged !== undefined ? patch.flagged : current.flagged,
    flagReason: patch.flagged === false ? undefined : patch.flagReason ?? current.flagReason,
  };
  state.jobs[idx] = updated;
  persistState();
  return updated;
}

export function bulkUpdateJobs(
  jobIds: string[],
  action: 'hide' | 'activate' | 'delete' | 'clear_flag'
): { affected: number } {
  const targetSet = new Set(jobIds);
  if (targetSet.size === 0) return { affected: 0 };

  let affected = 0;
  if (action === 'delete') {
    const before = state.jobs.length;
    state.jobs = state.jobs.filter((j) => !targetSet.has(j.id));
    affected = before - state.jobs.length;
  } else {
    state.jobs = state.jobs.map((j) => {
      if (!targetSet.has(j.id)) return j;
      affected += 1;
      if (action === 'hide') return { ...j, status: 'hidden' };
      if (action === 'activate') return { ...j, status: 'active', flagged: false, flagReason: undefined };
      return { ...j, flagged: false, flagReason: undefined };
    });
  }
  persistState();
  return { affected };
}

export function updateJobFeedSettings(patch: Partial<JobFeedSettings>): JobFeedSettings {
  state.settings = {
    ...state.settings,
    ...patch,
    enabledAdapters: {
      ...state.settings.enabledAdapters,
      ...(patch.enabledAdapters || {}),
    },
  };
  persistState();
  return state.settings;
}

export function queryPublishedJobs(params: {
  q?: string;
  level?: string;
  workMode?: string;
  country?: string;
  field?: string;
  source?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const autoHidden = autoHideExpiredJobs(state.jobs);
  if (autoHidden.hiddenCount > 0) {
    state.jobs = autoHidden.jobs;
    persistState();
  }

  let list = state.jobs.filter((j) => {
    if (params.status) {
      if (j.status !== params.status) return false;
    } else if (j.status !== 'active' || j.flagged) {
      return false;
    }
    if (params.level && j.level !== params.level) return false;
    if (params.workMode && j.workMode !== params.workMode) return false;
    if (params.country && j.country.toLowerCase() !== params.country.toLowerCase()) return false;
    if (params.field && j.field.toLowerCase() !== params.field.toLowerCase()) return false;
    if (params.source && !j.source.toLowerCase().includes(params.source.toLowerCase())) return false;
    if (params.q) {
      const qLower = params.q.toLowerCase();
      const hay = `${j.title} ${j.company} ${j.location} ${j.field} ${j.source}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });

  const total = list.length;
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(params.limit) || 20));
  const offset = (page - 1) * limit;
  const paged = list.slice(offset, offset + limit);

  return {
    jobs: paged,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

let schedulerStarted = false;
export function startJobFeedScheduler(aiClient: GoogleGenAI | null): void {
  if (schedulerStarted) return;
  schedulerStarted = true;
  setInterval(async () => {
    if (!state.settings.scheduleEnabled || state.settings.scheduleCadence === 'manual') return;
    const intervalMs =
      state.settings.scheduleCadence === '12h' ? 12 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    const lastMs = state.settings.lastScheduledRunAt ? Date.parse(state.settings.lastScheduledRunAt) : 0;
    if (Date.now() - lastMs < intervalMs) return;

    state.settings.lastScheduledRunAt = new Date().toISOString();
    for (const src of state.sources.filter((s) => s.enabled)) {
      if (src.type !== 'manual' && src.type !== 'csv') {
        await executeSourceImport(src.id, aiClient);
      }
    }
    persistState();
  }, 60 * 60 * 1000);
}
