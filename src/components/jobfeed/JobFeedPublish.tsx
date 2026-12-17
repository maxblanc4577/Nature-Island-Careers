import React, { useMemo, useState } from 'react';
import { JobFeedJobRecord } from '../../types/jobfeed';
import { Check, Code2, Copy, Download, ExternalLink, FileCode2, Rss } from 'lucide-react';

interface JobFeedPublishProps {
  jobs: JobFeedJobRecord[];
  primaryHex: string;
}

export const JobFeedPublish: React.FC<JobFeedPublishProps> = ({ jobs, primaryHex }) => {
  const [filterCountry, setFilterCountry] = useState('');
  const [filterWorkMode, setFilterWorkMode] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000';

  const apiUrl = useMemo(() => {
    const params = new URLSearchParams({ format: 'jobfeed', status: 'active', page: '1', limit: '20' });
    if (filterCountry) params.set('country', filterCountry);
    if (filterWorkMode) params.set('workMode', filterWorkMode);
    if (filterLevel) params.set('level', filterLevel);
    return `${origin}/api/jobs?${params.toString()}`;
  }, [origin, filterCountry, filterWorkMode, filterLevel]);

  const rssUrl = `${origin}/api/jobfeed/rss`;
  const csvUrl = `${origin}/api/jobfeed/csv`;
  const sitemapUrl = `${origin}/api/jobfeed/sitemap.xml`;
  const widgetSnippet = `<div id="jobfeed-widget"></div>\n<script src="${origin}/widget.js" defer></script>`;

  const previewJobs = useMemo(
    () => jobs.filter((j) => j.status === 'active' && !j.flagged).slice(0, 5),
    [jobs]
  );

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div data-testid="jobfeed-publish-screen" className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Publish & Export API
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Deliver normalized active job listings with original employer links and mandatory source attribution.
        </p>
      </div>

      {/* JSON API Explorer */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Code2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Public JSON API (<code className="font-mono">GET /api/jobs</code>)</span>
          </div>
          <a
            href={apiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
          >
            Open JSON <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={filterCountry}
            onChange={(e) => setFilterCountry(e.target.value)}
            placeholder="Filter ?country= (e.g. Dominica)"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          />
          <select
            value={filterWorkMode}
            onChange={(e) => setFilterWorkMode(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="">Any workMode</option>
            <option value="remote">remote</option>
            <option value="hybrid">hybrid</option>
            <option value="on-site">on-site</option>
          </select>
          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          >
            <option value="">Any level</option>
            <option value="Internship">Internship</option>
            <option value="Entry level">Entry level</option>
            <option value="Mid">Mid</option>
            <option value="Senior">Senior</option>
            <option value="Lead">Lead</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto">
          <span className="truncate">{apiUrl}</span>
          <button
            type="button"
            onClick={() => handleCopy('json', apiUrl)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 shrink-0 cursor-pointer"
          >
            {copiedKey === 'json' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === 'json' ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <pre className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto max-h-56">
          {JSON.stringify(
            {
              total: previewJobs.length,
              page: 1,
              limit: 20,
              jobs: previewJobs.map((j) => ({
                id: j.id,
                title: j.title,
                company: j.company,
                location: j.location,
                workMode: j.workMode,
                level: j.level,
                source: j.source,
                applyUrl: j.applyUrl,
              })),
            },
            null,
            2
          )}
        </pre>
      </section>

      {/* Feeds Grid: RSS, CSV, Sitemap */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Rss className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>RSS 2.0 Feed</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Syndicates active roles with direct employer apply links and source attribution.
            </p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <a
              href={rssUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              View RSS XML <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => handleCopy('rss', rssUrl)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {copiedKey === 'rss' ? 'Copied' : 'Copy URL'}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>CSV Export</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Formula-safe RFC-4180 CSV spreadsheet of active normalized job records.
            </p>
          </div>
          <a
            href={csvUrl}
            download="jobfeed-active-jobs.csv"
            style={{ backgroundColor: primaryHex }}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </a>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <FileCode2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>XML Sitemap</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Search-engine sitemap listing canonical URLs for every active job record.
            </p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <a
              href={sitemapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              Open sitemap.xml <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => handleCopy('sitemap', sitemapUrl)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {copiedKey === 'sitemap' ? 'Copied' : 'Copy URL'}
            </button>
          </div>
        </div>
      </div>

      {/* Embeddable Widget Snippet + Live Preview */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Embeddable Job-List Widget
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Paste this script snippet on any static page or CMS to display live active roles linking directly to original postings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('widget', widgetSnippet)}
            style={{ backgroundColor: primaryHex }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
          >
            {copiedKey === 'widget' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === 'widget' ? 'Copied Snippet' : 'Copy Embed Code'}</span>
          </button>
        </div>

        <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto">
          {widgetSnippet}
        </pre>

        {/* Live Widget Preview */}
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 space-y-2">
          <div className="text-xs font-bold text-slate-900 dark:text-white mb-2">
            Widget Output Preview
          </div>
          {previewJobs.map((job) => (
            <div
              key={job.id}
              className="py-2 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
            >
              <div>
                <a
                  href={job.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                >
                  {job.title}
                </a>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  {[job.company, job.location || job.country, job.workMode, `Source: ${job.source}`]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Original Apply Link →
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
