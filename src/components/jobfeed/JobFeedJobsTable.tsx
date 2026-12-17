import React, { useMemo, useState } from 'react';
import {
  JobFeedJobRecord,
  JobFeedStatus,
  JobLevel,
  WorkMode,
} from '../../types/jobfeed';
import { SafeJobDescription } from './SafeJobDescription';
import {
  AlertTriangle,
  ExternalLink,
  EyeOff,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface JobFeedJobsTableProps {
  jobs: JobFeedJobRecord[];
  primaryHex: string;
  onUpdateJob: (jobId: string, patch: Partial<JobFeedJobRecord>) => Promise<void>;
  onBulkAction: (ids: string[], action: 'hide' | 'activate' | 'delete' | 'clear_flag') => Promise<void>;
  onRunGeminiCleanup: (job: JobFeedJobRecord) => Promise<void>;
}

export const JobFeedJobsTable: React.FC<JobFeedJobsTableProps> = ({
  jobs,
  primaryHex,
  onUpdateJob,
  onBulkAction,
  onRunGeminiCleanup,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('All');
  const [workModeFilter, setWorkModeFilter] = useState<string>('All');
  const [countryFilter, setCountryFilter] = useState<string>('All');
  const [fieldFilter, setFieldFilter] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [editingJob, setEditingJob] = useState<JobFeedJobRecord | null>(null);
  const [isSavingDrawer, setIsSavingDrawer] = useState(false);
  const [isCleaningAi, setIsCleaningAi] = useState(false);

  const filterOptions = useMemo(() => {
    const countries = Array.from(new Set(jobs.map((j) => j.country).filter(Boolean))).sort();
    const fields = Array.from(new Set(jobs.map((j) => j.field).filter(Boolean))).sort();
    const sources = Array.from(new Set(jobs.map((j) => j.source).filter(Boolean))).sort();
    return { countries, fields, sources };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (q) {
        const hay = `${job.title} ${job.company} ${job.location} ${job.country} ${job.field} ${job.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (levelFilter !== 'All' && job.level !== levelFilter) return false;
      if (workModeFilter !== 'All' && job.workMode !== workModeFilter) return false;
      if (countryFilter !== 'All' && job.country !== countryFilter) return false;
      if (fieldFilter !== 'All' && job.field !== fieldFilter) return false;
      if (sourceFilter !== 'All' && job.source !== sourceFilter) return false;
      if (statusFilter === 'flagged') {
        if (!job.flagged) return false;
      } else if (statusFilter !== 'All' && job.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [jobs, searchQuery, levelFilter, workModeFilter, countryFilter, fieldFilter, sourceFilter, statusFilter]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredJobs.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredJobs.map((j) => j.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob) return;
    setIsSavingDrawer(true);
    await onUpdateJob(editingJob.id, editingJob);
    setIsSavingDrawer(false);
    setEditingJob(null);
  };

  return (
    <div data-testid="jobfeed-jobs-screen" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Normalized Jobs Inventory
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Inspect sanitized job listings, review flagged posts, filter attributes, or bulk curate.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
          Showing {filteredJobs.length} of {jobs.length} records
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search job title, company, location, or source..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <select
            aria-label="Filter by Level"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Levels</option>
            <option value="Internship">Internship</option>
            <option value="Entry level">Entry level</option>
            <option value="Mid">Mid</option>
            <option value="Senior">Senior</option>
            <option value="Lead">Lead</option>
          </select>

          <select
            aria-label="Filter by Work Mode"
            value={workModeFilter}
            onChange={(e) => setWorkModeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Work Modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="on-site">On-site</option>
          </select>

          <select
            aria-label="Filter by Country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Countries</option>
            {filterOptions.countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Field"
            value={fieldFilter}
            onChange={(e) => setFieldFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Fields</option>
            {filterOptions.fields.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Sources</option>
            {filterOptions.sources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Statuses</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="hidden">Hidden</option>
            <option value="flagged">Flagged for Review</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-blue-900 dark:text-blue-200 tabular-nums">
            {selectedIds.length} listing{selectedIds.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                await onBulkAction(selectedIds, 'activate');
                setSelectedIds([]);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Approve / Activate
            </button>
            <button
              type="button"
              onClick={async () => {
                await onBulkAction(selectedIds, 'hide');
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Hide Selected</span>
            </button>

            {confirmBulkDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    await onBulkAction(selectedIds, 'delete');
                    setSelectedIds([]);
                    setConfirmBulkDelete(false);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white cursor-pointer"
                >
                  Confirm Delete ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(false)}
                  className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filteredJobs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No job listings match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="p-3 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all filtered jobs"
                      checked={selectedIds.length > 0 && selectedIds.length === filteredJobs.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="p-3">Role & Company</th>
                  <th className="p-3">Location & Mode</th>
                  <th className="p-3">Level & Field</th>
                  <th className="p-3">Source & Apply Link</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredJobs.map((job) => (
                  <tr
                    key={job.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="p-3 align-top">
                      <input
                        type="checkbox"
                        aria-label={`Select ${job.title}`}
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleSelect(job.id)}
                      />
                    </td>
                    <td className="p-3 align-top max-w-xs">
                      <div className="font-bold text-slate-900 dark:text-white text-sm leading-snug">
                        {job.title}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300 font-medium mt-0.5">
                        {job.company}
                      </div>
                      {job.salaryMin && (
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {job.salaryCurrency || ''} {job.salaryMin.toLocaleString()}
                          {job.salaryMax ? ` – ${job.salaryMax.toLocaleString()}` : '+'}
                        </div>
                      )}
                      {job.flagged && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Flagged: {job.flagReason}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-3 align-top text-slate-700 dark:text-slate-300">
                      <div>{[job.location, job.country].filter(Boolean).join(', ') || 'Unspecified'}</div>
                      <div className="text-slate-500 dark:text-slate-400 capitalize mt-0.5">
                        {job.workMode || 'Unspecified mode'}
                      </div>
                    </td>
                    <td className="p-3 align-top text-slate-700 dark:text-slate-300">
                      <div>{job.level || 'Unspecified'}</div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                        {job.field || 'Uncategorized'}
                      </div>
                    </td>
                    <td className="p-3 align-top">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        Source: {job.source}
                      </div>
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        Original Posting <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="p-3 align-top">
                      <span
                        className={`font-semibold capitalize ${
                          job.status === 'active'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : job.status === 'expired'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="p-3 align-top text-right">
                      <button
                        type="button"
                        onClick={() => setEditingJob(job)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Inspect / Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Slide-Over Drawer */}
      {editingJob && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit Job Record"
            className="w-full max-w-xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Listing & Sanitized Preview
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Source: {editingJob.source} · {editingJob.attribution}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close edit drawer"
                onClick={() => setEditingJob(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editingJob.title}
                    onChange={(e) => setEditingJob({ ...editingJob, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    required
                    value={editingJob.company}
                    onChange={(e) => setEditingJob({ ...editingJob, company: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={editingJob.location}
                    onChange={(e) => setEditingJob({ ...editingJob, location: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    value={editingJob.country}
                    onChange={(e) => setEditingJob({ ...editingJob, country: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Work Mode
                  </label>
                  <select
                    value={editingJob.workMode}
                    onChange={(e) =>
                      setEditingJob({ ...editingJob, workMode: e.target.value as WorkMode })
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="">Unspecified</option>
                    <option value="remote">remote</option>
                    <option value="hybrid">hybrid</option>
                    <option value="on-site">on-site</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Level
                  </label>
                  <select
                    value={editingJob.level}
                    onChange={(e) =>
                      setEditingJob({ ...editingJob, level: e.target.value as JobLevel })
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="">Unspecified</option>
                    <option value="Internship">Internship</option>
                    <option value="Entry level">Entry level</option>
                    <option value="Mid">Mid</option>
                    <option value="Senior">Senior</option>
                    <option value="Lead">Lead</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Field
                  </label>
                  <input
                    type="text"
                    value={editingJob.field}
                    onChange={(e) => setEditingJob({ ...editingJob, field: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={editingJob.status}
                    onChange={(e) =>
                      setEditingJob({ ...editingJob, status: e.target.value as JobFeedStatus })
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="active">active</option>
                    <option value="expired">expired</option>
                    <option value="hidden">hidden</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Original Apply URL (Never Redirected)
                </label>
                <input
                  type="url"
                  required
                  value={editingJob.applyUrl}
                  onChange={(e) => setEditingJob({ ...editingJob, applyUrl: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  2-Sentence Summary & Classification
                </span>
                <button
                  type="button"
                  disabled={isCleaningAi}
                  onClick={async () => {
                    setIsCleaningAi(true);
                    await onRunGeminiCleanup(editingJob);
                    setIsCleaningAi(false);
                    setEditingJob(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isCleaningAi ? 'Analyzing...' : 'Run Gemini Cleanup'}</span>
                </button>
              </div>

              {editingJob.summary && (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                  {editingJob.summary}
                </div>
              )}

              <div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Sanitized HTML Description Preview
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-h-48 overflow-y-auto">
                  <SafeJobDescription html={editingJob.description} />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingJob(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingDrawer}
                  style={{ backgroundColor: primaryHex }}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                >
                  {isSavingDrawer ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
