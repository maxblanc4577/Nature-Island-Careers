import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  sanitizeJobHtml,
  detectSuspiciousJob,
  computeDedupeHash,
  autoHideExpiredJobs,
  checkSourceSupportNotice,
  parseCsvRows,
  applyColumnMappingToRows,
  escapeCsvCell,
  generateRssXml,
  generateJobsCsv,
  generateSitemapXml,
  generateEmbedWidgetScript,
} from '../utils/jobfeedSanitizer';
import { createClientSeedState, computeStatsFromData } from '../services/jobfeedService';
import { SafeJobDescription } from '../components/jobfeed/SafeJobDescription';
import { JobFeedDashboard } from '../components/jobfeed/JobFeedDashboard';
import { JobFeedSources } from '../components/jobfeed/JobFeedSources';
import { JobFeedPublish } from '../components/jobfeed/JobFeedPublish';

describe('JobFeed Importer Security, Normalization & UI', () => {
  it('sanitizes unsafe HTML tags, event handlers, and javascript: links while preserving safe prose', () => {
    const dirty =
      '<p onclick="alert(1)">Join <strong>Team</strong></p><script>fetch("evil")</script><iframe src="https://evil.test"></iframe><a href="javascript:alert(2)">Bad</a><a href="https://employer.example.com/apply">Apply</a>';
    const clean = sanitizeJobHtml(dirty);

    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('<strong>Team</strong>');
    expect(clean).toContain('href="https://employer.example.com/apply"');
  });

  it('flags suspicious listings soliciting fees, ID documents, or messaging-only contacts', () => {
    const feeFlag = detectSuspiciousJob(
      'Remote Clerk',
      '<p>Please pay a $50 registration fee before onboarding.</p>',
      'https://example.com/job'
    );
    expect(feeFlag.flagged).toBe(true);

    const kycFlag = detectSuspiciousJob(
      'Payroll Coordinator',
      '<p>Send your passport and bank account pin to apply.</p>',
      'https://example.com/job'
    );
    expect(kycFlag.flagged).toBe(true);

    const waFlag = detectSuspiciousJob(
      'Driver',
      '<p>Apply via WhatsApp only immediately</p>',
      'https://wa.me/17675551234'
    );
    expect(waFlag.flagged).toBe(true);

    const safeJob = detectSuspiciousJob(
      'Backend TypeScript Engineer',
      '<p>Build REST APIs and Postgres migrations.</p>',
      'https://boards.greenhouse.io/acme/jobs/123'
    );
    expect(safeJob.flagged).toBe(false);
  });

  it('computes deterministic deduplication hashes regardless of case or extra whitespace', () => {
    const h1 = computeDedupeHash('Senior  Software Engineer', 'Waitukubuli CleanTech', 'Roseau, DM');
    const h2 = computeDedupeHash('senior software engineer', 'waitukubuli cleantech ', 'roseau dm');
    const h3 = computeDedupeHash('Product Manager', 'Waitukubuli CleanTech', 'Roseau, DM');

    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });

  it('auto-hides expired jobs 7 days after expiration while keeping recent expirations in expired status', () => {
    const now = Date.parse('2026-06-15T12:00:00Z');
    const seed = createClientSeedState().jobs;
    const recentExpired = {
      ...seed[0],
      id: 'exp_recent',
      status: 'expired' as const,
      expiredAt: '2026-06-12T12:00:00Z',
    };
    const oldExpired = {
      ...seed[1],
      id: 'exp_old',
      status: 'expired' as const,
      expiredAt: '2026-06-05T12:00:00Z',
    };

    const res = autoHideExpiredJobs([recentExpired, oldExpired], now);
    expect(res.jobs.find((j) => j.id === 'exp_recent')?.status).toBe('expired');
    expect(res.jobs.find((j) => j.id === 'exp_old')?.status).toBe('hidden');
    expect(res.hiddenCount).toBe(1);
  });

  it('returns "Not supported." for scraping targets without permitted APIs or feeds', () => {
    const blocked = checkSourceSupportNotice('https://www.indeed.com/jobs?q=developer');
    expect(blocked.supported).toBe(false);
    expect(blocked.message).toContain('Not supported.');

    const allowed = checkSourceSupportNotice('stripe', 'greenhouse');
    expect(allowed.supported).toBe(true);
  });

  it('parses RFC-4180 CSV rows, maps columns, and prevents CSV formula injection', () => {
    const csv = `Job Title,Employer,Apply Link,Mode\n"Frontend, Lead",Blue Ocean,"https://blueocean.example/jobs/9",Remote`;
    const parsed = parseCsvRows(csv);
    expect(parsed.headers).toEqual(['Job Title', 'Employer', 'Apply Link', 'Mode']);
    expect(parsed.rows).toHaveLength(1);

    const mapped = applyColumnMappingToRows(
      parsed.rows,
      {
        title: 'Job Title',
        company: 'Employer',
        applyUrl: 'Apply Link',
        workMode: 'Mode',
      },
      'Partner CSV'
    );
    expect(mapped).toHaveLength(1);
    expect(mapped[0].title).toBe('Frontend, Lead');
    expect(mapped[0].workMode).toBe('remote');
    expect(mapped[0].attribution).toBe('Source: Partner CSV');

    expect(escapeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
  });

  it('generates valid RSS 2.0 XML, CSV, XML sitemap, and embeddable script outputs', () => {
    const seed = createClientSeedState().jobs;
    const rss = generateRssXml(seed, 'https://jobs.example.com');
    expect(rss).toContain('<rss version="2.0">');
    expect(rss).toContain('Source: Greenhouse');
    expect(rss).toContain(seed[0].applyUrl);

    const csv = generateJobsCsv(seed);
    expect(csv).toContain('title,company,location');
    expect(csv).toContain('Waitukubuli CleanTech');

    const sitemap = generateSitemapXml(seed, 'https://jobs.example.com');
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');

    const widget = generateEmbedWidgetScript('https://jobs.example.com');
    expect(widget).toContain('jobfeed-widget');
    expect(widget).toContain('/api/jobs?format=jobfeed');
  });

  it('renders JobFeed Dashboard, Sources (with Permissioned Gate), Publish, and SafeJobDescription', () => {
    const seed = createClientSeedState();
    const stats = computeStatsFromData(seed.jobs, seed.logs);

    const dashboardHtml = renderToStaticMarkup(
      React.createElement(JobFeedDashboard, {
        stats,
        sources: seed.sources,
        primaryHex: '#1D4ED8',
        isRunningAll: false,
        onRunAllImports: () => {},
        onOpenScreen: () => {},
      })
    );
    expect(dashboardHtml).toContain('jobfeed-dashboard-screen');
    expect(dashboardHtml).toContain('Total Active Jobs');
    expect(dashboardHtml).toContain('Greenhouse');

    const sourcesHtml = renderToStaticMarkup(
      React.createElement(JobFeedSources, {
        sources: seed.sources,
        settings: seed.settings,
        primaryHex: '#1D4ED8',
        onSaveSource: async () => {},
        onDeleteSource: async () => {},
        onTestSource: async () => ({ ok: true, count: 3, message: 'OK' }),
        onRunSource: async () => {},
        onUploadMappedRows: async () => {},
        onCreateManualJob: async () => {},
      })
    );
    expect(sourcesHtml).toContain('jobfeed-sources-screen');
    expect(sourcesHtml).toContain('Waitukubuli CleanTech');

    const publishHtml = renderToStaticMarkup(
      React.createElement(JobFeedPublish, {
        jobs: seed.jobs,
        primaryHex: '#1D4ED8',
      })
    );
    expect(publishHtml).toContain('jobfeed-publish-screen');
    expect(publishHtml).toContain('GET /api/jobs');
    expect(publishHtml).toContain('jobfeed-widget');

    const descHtml = renderToStaticMarkup(
      React.createElement(SafeJobDescription, {
        html: '<p>Hello <b>World</b><script>alert(9)</script></p>',
      })
    );
    expect(descHtml).toContain('<strong class="font-semibold">World</strong>');
    expect(descHtml).not.toContain('script');
  });
});
