import React, { useState } from 'react';
import {
  JobFeedJobRecord,
  JobFeedSourceConfig,
  SourceAdapterType,
} from '../../types/jobfeed';
import { Building2, ExternalLink, Play, Plus, RefreshCw } from 'lucide-react';

interface JobFeedCompaniesProps {
  sources: JobFeedSourceConfig[];
  jobs: JobFeedJobRecord[];
  primaryHex: string;
  onAddCompanyBoard: (payload: {
    name: string;
    type: 'greenhouse' | 'lever' | 'ashby';
    companyOrToken: string;
  }) => Promise<void>;
  onFetchNow: (sourceId: string) => Promise<void>;
}

const BOARD_TYPES: Array<{ type: 'greenhouse' | 'lever' | 'ashby'; label: string; endpointHint: string }> = [
  {
    type: 'greenhouse',
    label: 'Greenhouse',
    endpointHint: 'boards-api.greenhouse.io/v1/boards/{token}/jobs',
  },
  {
    type: 'lever',
    label: 'Lever',
    endpointHint: 'api.lever.co/v0/postings/{token}',
  },
  {
    type: 'ashby',
    label: 'Ashby',
    endpointHint: 'api.ashbyhq.com/posting-api/job-board/{token}',
  },
];

export const JobFeedCompanies: React.FC<JobFeedCompaniesProps> = ({
  sources,
  jobs,
  primaryHex,
  onAddCompanyBoard,
  onFetchNow,
}) => {
  const [boardType, setBoardType] = useState<'greenhouse' | 'lever' | 'ashby'>('greenhouse');
  const [companyName, setCompanyName] = useState('');
  const [boardToken, setBoardToken] = useState('');
  const [fetchingId, setFetchingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const companyBoards = sources.filter((s) =>
    (['greenhouse', 'lever', 'ashby'] as SourceAdapterType[]).includes(s.type)
  );

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!boardToken.trim()) {
      setErrorMsg('Enter a company name or board token.');
      return;
    }
    try {
      setFetchingId('adding');
      await onAddCompanyBoard({
        name: companyName.trim() || boardToken.trim(),
        type: boardType,
        companyOrToken: boardToken.trim(),
      });
      setCompanyName('');
      setBoardToken('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to connect company board.');
    } finally {
      setFetchingId(null);
    }
  };

  return (
    <div data-testid="jobfeed-companies-screen" className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Connected Company Boards
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Public Greenhouse, Lever, and Ashby career endpoints tracked by JobFeed Importer.
        </p>
      </div>

      {/* Quick Connect Form */}
      <form
        onSubmit={handleQuickAdd}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
      >
        <div className="text-sm font-bold text-slate-900 dark:text-white">
          Connect a Company Board
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              ATS Platform
            </label>
            <select
              value={boardType}
              onChange={(e) => setBoardType(e.target.value as 'greenhouse' | 'lever' | 'ashby')}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              {BOARD_TYPES.map((b) => (
                <option key={b.type} value={b.type}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Company Display Name
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Stripe"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Board Token / URL Slug *
            </label>
            <input
              type="text"
              required
              value={boardToken}
              onChange={(e) => setBoardToken(e.target.value)}
              placeholder="e.g. stripe"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={fetchingId === 'adding'}
              style={{ backgroundColor: primaryHex }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Connect & Fetch</span>
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Endpoint pattern: <span className="font-mono">{BOARD_TYPES.find((b) => b.type === boardType)?.endpointHint}</span>
        </p>

        {errorMsg && (
          <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-lg p-2.5">
            {errorMsg}
          </div>
        )}
      </form>

      {/* Boards Grid */}
      {companyBoards.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No company ATS boards connected yet. Add Greenhouse, Lever, or Ashby boards above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {companyBoards.map((board) => {
            const matchingJobs = jobs.filter(
              (j) =>
                j.sourceId === board.id ||
                j.source.toLowerCase().includes(board.name.toLowerCase()) ||
                (board.companyOrToken &&
                  j.company.toLowerCase().includes(board.companyOrToken.toLowerCase()))
            );
            const activeCount = matchingJobs.filter((j) => j.status === 'active' && !j.flagged).length;

            return (
              <div
                key={board.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 flex items-center justify-center text-blue-700 dark:text-blue-400 shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                          {board.name}
                        </h3>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {board.type} · {board.companyOrToken || 'configured'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                    <span>Active Listings</span>
                    <strong className="font-mono text-sm text-slate-900 dark:text-white tabular-nums">
                      {activeCount} / {matchingJobs.length}
                    </strong>
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    <span>Last fetch</span>
                    <span className="tabular-nums">
                      {board.lastRunAt ? new Date(board.lastRunAt).toLocaleDateString() : 'Never'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <a
                    href={board.termsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    API Terms <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    type="button"
                    data-testid={`fetch-company-${board.id}`}
                    disabled={fetchingId === board.id}
                    onClick={async () => {
                      setFetchingId(board.id);
                      await onFetchNow(board.id);
                      setFetchingId(null);
                    }}
                    style={{ backgroundColor: primaryHex }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  >
                    {fetchingId === board.id ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>Fetch now</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
