import React from 'react';
import {
  JobFeedDashboardStats,
  JobFeedSourceConfig,
} from '../../types/jobfeed';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  Globe2,
  Layers,
  Play,
  RefreshCw,
} from 'lucide-react';

interface JobFeedDashboardProps {
  stats: JobFeedDashboardStats;
  sources: JobFeedSourceConfig[];
  primaryHex: string;
  isRunningAll: boolean;
  onRunAllImports: () => void;
  onOpenScreen: (screen: 'sources' | 'jobs' | 'logs' | 'publish') => void;
}

export const JobFeedDashboard: React.FC<JobFeedDashboardProps> = ({
  stats,
  sources,
  primaryHex,
  isRunningAll,
  onRunAllImports,
  onOpenScreen,
}) => {
  const maxSourceCount = Math.max(1, ...stats.jobsPerSource.map((s) => s.count));
  const maxCountryCount = Math.max(1, ...stats.topCountries.map((c) => c.count));
  const maxFieldCount = Math.max(1, ...stats.topFields.map((f) => f.count));

  return (
    <div data-testid="jobfeed-dashboard-screen" className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Import Overview
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Active normalized inventory, source health, and regional field distribution.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-testid="run-all-imports-btn"
            disabled={isRunningAll}
            onClick={onRunAllImports}
            style={{ backgroundColor: primaryHex }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-xs hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
          >
            {isRunningAll ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span>{isRunningAll ? 'Running Imports...' : 'Run Enabled Imports'}</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Total Active Jobs</span>
            <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.totalActiveJobs}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.totalJobs} total stored · {stats.expiredJobsCount} expired · {stats.hiddenJobsCount} hidden
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Enabled Sources</span>
            <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {sources.filter((s) => s.enabled).length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {sources.length} configured adapters
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Last Run Status</span>
            {stats.lastRun?.status === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </div>
          <div className="mt-2 text-lg font-bold text-slate-900 dark:text-white capitalize truncate">
            {stats.lastRun ? stats.lastRun.status : 'Idle'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
            {stats.lastRun
              ? `${stats.lastRun.sourceName} · ${new Date(stats.lastRun.finishedAt).toLocaleString()}`
              : 'No import runs recorded yet'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Flagged / Run Errors</span>
            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.flaggedJobsCount + stats.recentErrors.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.flaggedJobsCount} suspicious hidden · {stats.recentErrors.length} failed runs
          </div>
        </div>
      </div>

      {/* Distribution Grid: Jobs Per Source, Top Countries, Top Fields */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Jobs Per Source */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Jobs by Source
            </h3>
            <button
              type="button"
              onClick={() => onOpenScreen('sources')}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Manage
            </button>
          </div>

          {stats.jobsPerSource.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              No imported jobs yet. Connect a board or upload a CSV in Sources.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.jobsPerSource.map((item) => (
                <div key={item.source} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {item.source}
                    </span>
                    <span className="font-mono font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                      {item.activeCount} active / {item.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(8, Math.round((item.count / maxSourceCount) * 100))}%`,
                        backgroundColor: primaryHex,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Top Countries */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Globe2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Top Countries
            </h3>
            <button
              type="button"
              onClick={() => onOpenScreen('jobs')}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Filter Jobs
            </button>
          </div>

          {stats.topCountries.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              No active country data available yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stats.topCountries.map((item) => (
                <div key={item.country} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {item.country}
                    </span>
                    <span className="font-mono font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500 dark:bg-blue-400"
                      style={{
                        width: `${Math.max(10, Math.round((item.count / maxCountryCount) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Top Fields */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Top Fields & Disciplines
            </h3>
            <button
              type="button"
              onClick={() => onOpenScreen('publish')}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Export API
            </button>
          </div>

          {stats.topFields.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              Fields populate automatically on import or via Gemini cleanup.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stats.topFields.map((item) => (
                <div key={item.field} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {item.field}
                    </span>
                    <span className="font-mono font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-sky-600 dark:bg-sky-400"
                      style={{
                        width: `${Math.max(10, Math.round((item.count / maxFieldCount) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Errors Panel */}
      {stats.recentErrors.length > 0 && (
        <section className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Recent Import Errors
            </h3>
            <button
              type="button"
              onClick={() => onOpenScreen('logs')}
              className="text-xs font-semibold text-rose-800 dark:text-rose-300 hover:underline cursor-pointer"
            >
              Inspect & Retry in Log
            </button>
          </div>
          <div className="space-y-2">
            {stats.recentErrors.map((err) => (
              <div
                key={err.logId}
                className="text-xs bg-white dark:bg-slate-900 border border-rose-200/80 dark:border-rose-900 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {err.sourceName}
                  </span>
                  <span className="text-rose-700 dark:text-rose-300 block sm:inline sm:ml-2">
                    {err.errors.join(' ')}
                  </span>
                </div>
                <span className="text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                  {new Date(err.finishedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
