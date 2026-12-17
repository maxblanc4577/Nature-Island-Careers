import React, { useState } from 'react';
import { JobFeedImportRunLog } from '../../types/jobfeed';
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';

interface JobFeedImportLogProps {
  logs: JobFeedImportRunLog[];
  primaryHex: string;
  onRetryFailed: (log: JobFeedImportRunLog) => Promise<void>;
}

export const JobFeedImportLog: React.FC<JobFeedImportLogProps> = ({
  logs,
  primaryHex,
  onRetryFailed,
}) => {
  const [retryingLogId, setRetryingLogId] = useState<string | null>(null);

  return (
    <div data-testid="jobfeed-logs-screen" className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Import Execution Log
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Every scheduled and on-demand import run with counts, errors, and one-click retry for failed sources.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No import runs recorded yet. Trigger an import from Dashboard or Sources.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="p-3">Source</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Found</th>
                  <th className="p-3 text-right">New</th>
                  <th className="p-3 text-right">Updated</th>
                  <th className="p-3 text-right">Expired</th>
                  <th className="p-3">Errors / Details</th>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="p-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {log.sourceName}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {log.sourceType}
                      </div>
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold capitalize ${
                          log.status === 'success'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : log.status === 'partial'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {log.status === 'error' ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {log.status}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {log.jobsFound}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      +{log.newCount}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400">
                      {log.updatedCount}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                      {log.expiredCount}
                    </td>
                    <td className="p-3 max-w-xs text-slate-600 dark:text-slate-300">
                      {log.errors && log.errors.length > 0 ? (
                        <span className="text-rose-700 dark:text-rose-300">
                          {log.errors.join('; ')}
                        </span>
                      ) : (
                        <span className="text-slate-400">No errors</span>
                      )}
                    </td>
                    <td className="p-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {new Date(log.finishedAt).toLocaleString()}
                    </td>
                    <td className="p-3 text-right">
                      {(log.status === 'error' || log.errors.length > 0) && (
                        <button
                          type="button"
                          disabled={retryingLogId === log.id}
                          onClick={async () => {
                            setRetryingLogId(log.id);
                            await onRetryFailed(log);
                            setRetryingLogId(null);
                          }}
                          style={{ backgroundColor: primaryHex }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-3 h-3 ${retryingLogId === log.id ? 'animate-spin' : ''}`}
                          />
                          <span>Retry failed</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
