import {
  JobFeedJobRecord,
  JobLevel,
  SourceAdapterType,
  WorkMode,
} from '../types/jobfeed';

const ALLOWED_HTML_TAGS = new Set([
  'p',
  'br',
  'ul',
  'ol',
  'li',
  'b',
  'strong',
  'i',
  'em',
  'u',
  'h2',
  'h3',
  'h4',
  'blockquote',
  'code',
  'pre',
  'a',
]);

export function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function sanitizeApplyUrl(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Strips dangerous tags (script, iframe, object, embed, style, svg, form),
 * strips inline event handlers (on*="..."), blocks javascript:/data: URIs,
 * and allows only a clean allowlist of prose formatting tags.
 */
export function sanitizeJobHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  // Decode basic entities when feeds double-encode HTML
  let html = rawHtml
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');

  // Remove dangerous elements along with their inner content
  html = html
    .replace(/<\s*(script|style|iframe|object|embed|svg|math|form|noscript|template)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, ' ')
    .replace(/<\s*(script|style|iframe|object|embed|svg|math|form|input|button|meta|link|base)[^>]*\/?\s*>/gi, ' ');

  // Filter remaining tags through a strict allowlist
  html = html.replace(/<\s*(\/?)\s*([a-zA-Z0-9]+)([^>]*)>/g, (_full, closingSlash: string, tagRaw: string, attrsRaw: string) => {
    const tag = tagRaw.toLowerCase();
    if (!ALLOWED_HTML_TAGS.has(tag)) {
      return tag === 'div' || tag === 'section' || tag === 'article' ? (closingSlash ? '</p>' : '<p>') : ' ';
    }
    if (closingSlash) {
      return `</${tag}>`;
    }
    if (tag === 'br') {
      return '<br />';
    }
    if (tag === 'a') {
      const hrefMatch = attrsRaw.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const rawHref = hrefMatch?.[1] || hrefMatch?.[2] || hrefMatch?.[3] || '';
      const safeHref = sanitizeApplyUrl(rawHref);
      if (!safeHref || safeHref.startsWith('/')) {
        return '<a href="#source-link" rel="noopener noreferrer">';
      }
      return `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">`;
    }
    return `<${tag}>`;
  });

  // Neutralize any leftover javascript: or data: strings outside tags
  html = html
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!html) return '';
  if (!/<[a-z]+[\s>]/i.test(html)) {
    return `<p>${escapeHtml(html)}</p>`;
  }
  return html.slice(0, 20000);
}

export function stripHtmlToText(html: string): string {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectSuspiciousJob(
  title: string,
  description: string,
  applyUrl: string
): { flagged: boolean; reason?: string } {
  const combined = `${title} ${stripHtmlToText(description)}`.toLowerCase();

  const paymentPatterns = [
    /\b(registration|processing|application|training|background check|equipment)\s+fee\b/i,
    /\bpay\s+(us\s+)?to\s+apply\b/i,
    /\bupfront\s+(payment|deposit|fee)\b/i,
    /\b(wire\s+transfer|western\s+union|moneygram|gift\s+card|crypto\s+deposit)\b/i,
  ];
  for (const re of paymentPatterns) {
    if (re.test(combined)) {
      return {
        flagged: true,
        reason: 'Suspicious payment or fee solicitation detected in job content.',
      };
    }
  }

  const identityPatterns = [
    /\b(send|upload|provide|text)\s+(your\s+)?(passport|national\s+id|social\s+security|ssn|bank\s+account|pin\s+number|credit\s+card)\b/i,
    /\bfront\s+and\s+back\s+of\s+(your\s+)?id\b/i,
  ];
  for (const re of identityPatterns) {
    if (re.test(combined)) {
      return {
        flagged: true,
        reason: 'Suspicious request for personal identity documents or banking details.',
      };
    }
  }

  const messagingOnlyPatterns = [
    /\bapply\s+(via|only\s+(on|via))\s+(whatsapp|telegram|signal)\b/i,
    /\b(whatsapp|telegram)\s+only\b/i,
    /\bcontact\s+hr\s+on\s+(whatsapp|telegram)\b/i,
  ];
  const lowerUrl = (applyUrl || '').toLowerCase();
  if (
    messagingOnlyPatterns.some((re) => re.test(combined)) ||
    lowerUrl.includes('wa.me/') ||
    lowerUrl.includes('t.me/') ||
    lowerUrl.includes('whatsapp.com/')
  ) {
    return {
      flagged: true,
      reason: 'Messaging-app-only recruitment channel flagged for admin review.',
    };
  }

  return { flagged: false };
}

/**
 * Deterministic cross-runtime hash of normalized title + company + location
 * for deduplicating listings across imports.
 */
export function computeDedupeHash(title: string, company: string, location: string): string {
  const normalized = [title, company, location]
    .map((s) =>
      String(s || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
    )
    .join('|');

  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `jf_${part1}${part2}`;
}

export function normalizeWorkMode(raw: unknown): WorkMode {
  const text = String(raw || '').toLowerCase();
  if (!text) return '';
  if (/\bhybrid\b/.test(text)) return 'hybrid';
  if (/\b(remote|work\s*from\s*home|wfh|distributed|anywhere)\b/.test(text)) return 'remote';
  if (/\b(on-?site|onsite|in-?person|in\s+office)\b/.test(text)) return 'on-site';
  return '';
}

export function normalizeJobLevel(raw: unknown): JobLevel {
  const text = String(raw || '').toLowerCase();
  if (!text) return '';
  if (/\b(intern|internship|co-op|apprentice)\b/.test(text)) return 'Internship';
  if (/\b(entry[\s-]*level|junior|jr\.?|graduate|associate)\b/.test(text)) return 'Entry level';
  if (/\b(lead|principal|staff|head\s+of|director|vp)\b/.test(text)) return 'Lead';
  if (/\b(senior|sr\.?)\b/.test(text)) return 'Senior';
  if (/\b(mid[\s-]*level|mid|intermediate)\b/.test(text)) return 'Mid';
  return '';
}

export function checkSourceSupportNotice(inputUrlOrName: string, adapterType?: SourceAdapterType): {
  supported: boolean;
  message?: string;
} {
  const trimmed = String(inputUrlOrName || '').trim().toLowerCase();
  const allowedAdapters = new Set<SourceAdapterType>([
    'greenhouse',
    'lever',
    'ashby',
    'adzuna',
    'usajobs',
    'remotive',
    'rss',
    'json',
    'csv',
    'permissioned',
    'manual',
  ]);
  if (adapterType && !allowedAdapters.has(adapterType)) {
    return { supported: false, message: 'Not supported.' };
  }
  const blockedScrapingHints = [
    'linkedin.com/jobs',
    'indeed.com/jobs',
    'glassdoor.com',
    'ziprecruiter.com',
    'monster.com',
    'scrape:',
    'html-scrape',
    'captcha',
  ];
  if (blockedScrapingHints.some((hint) => trimmed.includes(hint))) {
    return {
      supported: false,
      message: 'Not supported. This source has no permitted API, feed, or written license configured.',
    };
  }
  return { supported: true };
}

/**
 * Automatically transitions jobs that have been expired for more than 7 days to status = 'hidden'.
 */
export function autoHideExpiredJobs(
  jobs: JobFeedJobRecord[],
  nowMs: number = Date.now()
): { jobs: JobFeedJobRecord[]; hiddenCount: number } {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  let hiddenCount = 0;

  const updated = jobs.map((job) => {
    if (job.status === 'hidden') return job;

    const expiryAnchor = job.expiredAt || job.expiresAt;
    const expiryMs = expiryAnchor ? Date.parse(expiryAnchor) : NaN;

    if (job.status === 'expired') {
      const expiredSinceMs = job.expiredAt ? Date.parse(job.expiredAt) : expiryMs;
      if (Number.isFinite(expiredSinceMs) && nowMs - expiredSinceMs >= sevenDaysMs) {
        hiddenCount += 1;
        return { ...job, status: 'hidden' as const };
      }
      return job;
    }

    if (job.status === 'active' && Number.isFinite(expiryMs) && nowMs > expiryMs) {
      if (nowMs - expiryMs >= sevenDaysMs) {
        hiddenCount += 1;
        return {
          ...job,
          status: 'hidden' as const,
          expiredAt: job.expiredAt || new Date(expiryMs).toISOString(),
        };
      }
      return {
        ...job,
        status: 'expired' as const,
        expiredAt: job.expiredAt || new Date(expiryMs).toISOString(),
      };
    }

    return job;
  });

  return { jobs: updated, hiddenCount };
}

export function parseCsvRows(csvText: string): { headers: string[]; rows: Record<string, string>[] } {
  const clean = String(csvText || '').replace(/^\uFEFF/, '');
  if (!clean.trim()) return { headers: [], rows: [] };

  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) matrix.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) matrix.push(row);

  if (matrix.length === 0) return { headers: [], rows: [] };

  const headers = matrix[0].map((h, idx) => h || `Column_${idx + 1}`);
  const rows: Record<string, string>[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = matrix[r][idx] || '';
    });
    rows.push(record);
  }
  return { headers, rows };
}

export function applyColumnMappingToRows(
  rows: Record<string, string>[],
  mapping: Record<string, string>,
  sourceName: string,
  sourceId?: string
): Partial<JobFeedJobRecord>[] {
  const nowIso = new Date().toISOString();
  const defaultExpires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  return rows
    .slice(0, 250)
    .map((row, idx) => {
      const read = (field: string) => {
        const mappedCol = mapping[field];
        if (!mappedCol) return '';
        return String(row[mappedCol] || '').trim();
      };

      const title = read('title').slice(0, 200);
      const company = read('company').slice(0, 160);
      const applyUrl = sanitizeApplyUrl(read('applyUrl'));
      if (!title || !company || !applyUrl) return null;

      const location = read('location').slice(0, 160);
      const country = read('country').slice(0, 100);
      const rawDescription = read('description') || `<p>${escapeHtml(title)} at ${escapeHtml(company)}</p>`;
      const description = sanitizeJobHtml(rawDescription);
      const salaryMinRaw = Number(read('salaryMin').replace(/[^0-9.]/g, ''));
      const salaryMaxRaw = Number(read('salaryMax').replace(/[^0-9.]/g, ''));
      const salaryCurrency = read('salaryCurrency').slice(0, 16);
      const sourceJobId = (read('sourceJobId') || `${sourceId || 'csv'}_${idx}_${computeDedupeHash(title, company, location)}`).slice(0, 200);
      const flagCheck = detectSuspiciousJob(title, description, applyUrl);

      return {
        id: `jf_${computeDedupeHash(sourceJobId, sourceName, company)}`,
        title,
        company,
        companyLogoUrl: sanitizeApplyUrl(read('companyLogoUrl')) || undefined,
        location,
        country,
        workMode: normalizeWorkMode(read('workMode')),
        level: normalizeJobLevel(read('level')),
        field: read('field').slice(0, 120),
        salaryMin: Number.isFinite(salaryMinRaw) && salaryMinRaw > 0 ? salaryMinRaw : null,
        salaryMax: Number.isFinite(salaryMaxRaw) && salaryMaxRaw > 0 ? salaryMaxRaw : null,
        salaryCurrency: salaryCurrency || undefined,
        description,
        applyUrl,
        source: sourceName,
        sourceId,
        sourceJobId,
        attribution: `Source: ${sourceName}`,
        postedAt: read('postedAt') || nowIso,
        importedAt: nowIso,
        expiresAt: read('expiresAt') || defaultExpires,
        status: flagCheck.flagged ? 'hidden' : 'active',
        visaSponsorship:
          read('visaSponsorship').toLowerCase() === 'true' ||
          read('visaSponsorship').toLowerCase() === 'yes'
            ? true
            : read('visaSponsorship').toLowerCase() === 'false' ||
                read('visaSponsorship').toLowerCase() === 'no'
              ? false
              : null,
        flagged: flagCheck.flagged,
        flagReason: flagCheck.reason,
        dedupeHash: computeDedupeHash(title, company, location),
      } satisfies Partial<JobFeedJobRecord>;
    })
    .filter(Boolean) as Partial<JobFeedJobRecord>[];
}

export function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  // Mitigate CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function generateJobsCsv(jobs: JobFeedJobRecord[]): string {
  const headers = [
    'id',
    'title',
    'company',
    'location',
    'country',
    'workMode',
    'level',
    'field',
    'salaryMin',
    'salaryMax',
    'salaryCurrency',
    'applyUrl',
    'source',
    'sourceJobId',
    'postedAt',
    'expiresAt',
    'status',
    'visaSponsorship',
    'attribution',
  ];
  const lines = [headers.join(',')];
  for (const job of jobs) {
    lines.push(
      [
        job.id,
        job.title,
        job.company,
        job.location,
        job.country,
        job.workMode,
        job.level,
        job.field,
        job.salaryMin ?? '',
        job.salaryMax ?? '',
        job.salaryCurrency ?? '',
        job.applyUrl,
        job.source,
        job.sourceJobId,
        job.postedAt,
        job.expiresAt,
        job.status,
        job.visaSponsorship ?? '',
        job.attribution || `Source: ${job.source}`,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
}

export function generateRssXml(
  jobs: JobFeedJobRecord[],
  baseUrl: string,
  siteTitle = 'JobFeed Importer Active Listings'
): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const activeJobs = jobs.filter((j) => j.status === 'active' && !j.flagged);

  const items = activeJobs
    .slice(0, 100)
    .map((job) => {
      const summary = stripHtmlToText(job.summary || job.description).slice(0, 420);
      const attributionLine = job.attribution || `Source: ${job.source}`;
      return [
        '    <item>',
        `      <title>${escapeXml(`${job.title} — ${job.company}`)}</title>`,
        `      <link>${escapeXml(job.applyUrl)}</link>`,
        `      <guid isPermaLink="false">${escapeXml(job.id)}</guid>`,
        `      <pubDate>${new Date(job.postedAt || job.importedAt).toUTCString()}</pubDate>`,
        `      <description>${escapeXml(`${summary} (${attributionLine})`)}</description>`,
        job.field ? `      <category>${escapeXml(job.field)}</category>` : '',
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    '  <channel>',
    `    <title>${escapeXml(siteTitle)}</title>`,
    `    <link>${escapeXml(cleanBase)}/jobfeed</link>`,
    '    <description>Permitted, normalized active job listings with original employer apply links.</description>',
    `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    items,
    '  </channel>',
    '</rss>',
  ].join('\n');
}

export function generateSitemapXml(jobs: JobFeedJobRecord[], baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const activeJobs = jobs.filter((j) => j.status === 'active' && !j.flagged);
  const urls = activeJobs
    .slice(0, 500)
    .map((job) => {
      const jobLink = job.applyUrl || `${cleanBase}/api/jobs/${encodeURIComponent(job.id)}`;
      return [
        '  <url>',
        `    <loc>${escapeXml(jobLink)}</loc>`,
        `    <lastmod>${new Date(job.importedAt || job.postedAt || Date.now()).toISOString().split('T')[0]}</lastmod>`,
        '    <changefreq>daily</changefreq>',
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>',
    `    <loc>${escapeXml(cleanBase)}/</loc>`,
    '    <changefreq>daily</changefreq>',
    '  </url>',
    urls,
    '</urlset>',
  ].join('\n');
}

export function generateEmbedWidgetScript(baseUrl: string): string {
  const cleanBase = JSON.stringify(baseUrl.replace(/\/+$/, ''));
  return `(function () {
  var BASE = ${cleanBase};
  var container = document.getElementById('jobfeed-widget');
  if (!container) return;
  container.innerHTML = '';
  var wrapper = document.createElement('div');
  wrapper.style.fontFamily = 'system-ui, -apple-system, sans-serif';
  wrapper.style.border = '1px solid #cbd5e1';
  wrapper.style.borderRadius = '8px';
  wrapper.style.background = '#ffffff';
  wrapper.style.color = '#0f172a';
  wrapper.style.padding = '16px';
  var heading = document.createElement('div');
  heading.style.fontWeight = '700';
  heading.style.fontSize = '15px';
  heading.style.marginBottom = '10px';
  heading.textContent = 'Open Roles';
  wrapper.appendChild(heading);
  var status = document.createElement('p');
  status.style.fontSize = '13px';
  status.style.color = '#475569';
  status.textContent = 'Loading permitted listings...';
  wrapper.appendChild(status);
  container.appendChild(wrapper);

  fetch(BASE + '/api/jobs?format=jobfeed&status=active&limit=10')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var list = Array.isArray(data.jobs) ? data.jobs : [];
      wrapper.removeChild(status);
      if (list.length === 0) {
        var empty = document.createElement('p');
        empty.style.fontSize = '13px';
        empty.textContent = 'No active jobs published right now.';
        wrapper.appendChild(empty);
        return;
      }
      list.forEach(function (job) {
        var row = document.createElement('div');
        row.style.borderTop = '1px solid #e2e8f0';
        row.style.padding = '10px 0';
        var titleLink = document.createElement('a');
        titleLink.href = job.applyUrl || '#';
        titleLink.target = '_blank';
        titleLink.rel = 'noopener noreferrer';
        titleLink.style.fontWeight = '600';
        titleLink.style.fontSize = '14px';
        titleLink.style.color = '#1d4ed8';
        titleLink.style.textDecoration = 'none';
        titleLink.textContent = job.title || 'Open Position';
        var meta = document.createElement('div');
        meta.style.fontSize = '12px';
        meta.style.color = '#475569';
        meta.style.marginTop = '3px';
        meta.textContent = [job.company, job.location || job.country, job.workMode, 'Source: ' + (job.source || 'Partner')].filter(Boolean).join(' · ');
        row.appendChild(titleLink);
        row.appendChild(meta);
        wrapper.appendChild(row);
      });
    })
    .catch(function () {
      status.textContent = 'Unable to load job listings at this time.';
    });
})();`;
}
