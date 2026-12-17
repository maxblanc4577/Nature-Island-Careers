import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, signOutFromFirebase } from '../../firebase';
import { useJobContext } from '../../context/JobContext';
import {
  JobFeedImportRunLog,
  JobFeedJobRecord,
  JobFeedSettings,
  JobLevel,
  WorkMode,
} from '../../types/jobfeed';
import {
  computeStatsFromData,
  createClientSeedState,
  fetchJobFeedAuthConfig,
  getActiveAuthHeaders,
  JobFeedStatePayload,
  loadLocalJobFeedState,
  saveLocalJobFeedState,
  signInJobFeedWithGoogle,
  syncJobFeedStateToFirestore,
} from '../../services/jobfeedService';
import { JobFeedDashboard } from './JobFeedDashboard';
import { JobFeedSources } from './JobFeedSources';
import { JobFeedCompanies } from './JobFeedCompanies';
import { JobFeedJobsTable } from './JobFeedJobsTable';
import { JobFeedImportLog } from './JobFeedImportLog';
import { JobFeedPublish } from './JobFeedPublish';
import { JobFeedSettingsScreen } from './JobFeedSettings';
import { computeDedupeHash, sanitizeApplyUrl, sanitizeJobHtml } from '../../utils/jobfeedSanitizer';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  ClipboardList,
  Database,
  Globe,
  LayoutDashboard,
  LogOut,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
} from 'lucide-react';

export type JobFeedScreenId =
  | 'dashboard'
  | 'sources'
  | 'companies'
  | 'jobs'
  | 'logs'
  | 'publish'
  | 'settings';

interface JobFeedImporterAppProps {
  onReturnMainSite: () => void;
  onOpenAdminLoginModal: () => void;
}

export const JobFeedImporterApp: React.FC<JobFeedImporterAppProps> = ({
  onReturnMainSite,
  onOpenAdminLoginModal,
}) => {
  const { isAdminLoggedIn, adminSessionToken: adminToken } = useJobContext();
  const [activeScreen, setActiveScreen] = useState<JobFeedScreenId>('dashboard');

  const [adminEmail, setAdminEmail] = useState<string>('info@natureislecareers.com');
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [googleAdminEmail, setGoogleAdminEmail] = useState<string | null>(() => {
    const email = auth.currentUser?.email?.trim().toLowerCase() || null;
    return email;
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [feedState, setFeedState] = useState<JobFeedStatePayload>(() => loadLocalJobFeedState());
  const [isLoadingState, setIsLoadingState] = useState(true);
  const [isRunningAll, setIsRunningAll] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const isAuthorized =
    isAdminLoggedIn ||
    Boolean(
      googleAdminEmail &&
        auth.currentUser?.emailVerified &&
        googleAdminEmail.toLowerCase() === adminEmail.toLowerCase()
    );

  // Sync Firebase Auth listener & server auth config
  useEffect(() => {
    let mounted = true;
    fetchJobFeedAuthConfig().then((cfg) => {
      if (!mounted) return;
      setAdminEmail(cfg.adminEmail);
      setGeminiConfigured(cfg.geminiConfigured);
    });

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!mounted) return;
      setGoogleAdminEmail(fbUser?.emailVerified ? fbUser.email?.trim().toLowerCase() || null : null);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const applyNewState = useCallback((next: JobFeedStatePayload) => {
    const computedStats = computeStatsFromData(next.jobs, next.logs);
    const enriched = { ...next, stats: computedStats };
    setFeedState(enriched);
    saveLocalJobFeedState(enriched);
    void syncJobFeedStateToFirestore(enriched);
  }, []);

  const refreshFromServer = useCallback(async () => {
    if (!isAuthorized) {
      setIsLoadingState(false);
      return;
    }
    setIsLoadingState(true);
    setBannerError(null);
    try {
      const headers = await getActiveAuthHeaders(adminToken);
      const res = await fetch('/api/jobfeed/state', { headers });
      if (res.ok) {
        const data = (await res.json()) as JobFeedStatePayload;
        applyNewState(data);
      }
    } catch {
      // Keep localStorage fallback silently when server is offline
    } finally {
      setIsLoadingState(false);
    }
  }, [isAuthorized, adminToken, applyNewState]);

  useEffect(() => {
    refreshFromServer();
  }, [refreshFromServer]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const result = await signInJobFeedWithGoogle(adminEmail);
      setGoogleAdminEmail(result.signedInEmail || adminEmail);
    } catch (err: any) {
      setAuthError(err?.message || 'Google Sign-In failed.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutFromFirebase();
    setGoogleAdminEmail(null);
  };

  const callServerMutation = async (
    url: string,
    method: 'POST' | 'PATCH' | 'DELETE',
    body?: unknown
  ): Promise<any> => {
    setBannerError(null);
    const headers = await getActiveAuthHeaders(adminToken);
    const res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    if (data.state) {
      applyNewState(data.state);
    }
    return data;
  };

  const handleRunAllImports = async () => {
    setIsRunningAll(true);
    try {
      await callServerMutation('/api/jobfeed/import/run', 'POST', { runAll: true });
    } catch (err: any) {
      setBannerError(err?.message || 'Scheduled/bulk import failed.');
    } finally {
      setIsRunningAll(false);
    }
  };

  const handleSaveSource = async (payload: Record<string, any>) => {
    try {
      if (payload.id) {
        await callServerMutation(`/api/jobfeed/sources/${encodeURIComponent(payload.id)}`, 'PATCH', payload);
      } else {
        await callServerMutation('/api/jobfeed/sources', 'POST', payload);
      }
    } catch (err: any) {
      if (String(err?.message).includes('Not supported') || String(err?.message).includes('permission')) {
        throw err;
      }
      // localStorage fallback if server is unavailable
      const nowIso = new Date().toISOString();
      const nextSource = {
        ...payload,
        id: payload.id || `src_${Date.now()}`,
        createdAt: payload.createdAt || nowIso,
        updatedAt: nowIso,
      };
      const existingIdx = feedState.sources.findIndex((s) => s.id === nextSource.id);
      const nextSources =
        existingIdx >= 0
          ? feedState.sources.map((s) => (s.id === nextSource.id ? (nextSource as any) : s))
          : [nextSource as any, ...feedState.sources];
      applyNewState({ ...feedState, sources: nextSources });
    }
  };

  const handleDeleteSource = async (id: string) => {
    try {
      await callServerMutation(`/api/jobfeed/sources/${encodeURIComponent(id)}`, 'DELETE');
    } catch {
      applyNewState({
        ...feedState,
        sources: feedState.sources.filter((s) => s.id !== id),
      });
    }
  };

  const handleTestSource = async (id: string) => {
    try {
      const headers = await getActiveAuthHeaders(adminToken);
      const res = await fetch(`/api/jobfeed/sources/${encodeURIComponent(id)}/test`, {
        method: 'POST',
        headers,
      });
      return await res.json();
    } catch (err: any) {
      return { ok: false, count: 0, message: err?.message || 'Connection test failed.' };
    }
  };

  const handleRunSource = async (sourceId: string) => {
    try {
      await callServerMutation('/api/jobfeed/import/run', 'POST', { sourceId });
    } catch (err: any) {
      setBannerError(err?.message || 'Unable to run import.');
    }
  };

  const handleRetryFailedLog = async (log: JobFeedImportRunLog) => {
    try {
      await callServerMutation('/api/jobfeed/import/run', 'POST', {
        sourceId: log.sourceId,
        retriedFromLogId: log.id,
      });
    } catch (err: any) {
      setBannerError(err?.message || 'Retry failed.');
    }
  };

  const handleUploadMappedRows = async (rows: Partial<JobFeedJobRecord>[], sourceName: string) => {
    try {
      await callServerMutation('/api/jobfeed/import/upload', 'POST', { rows, sourceName });
    } catch {
      // local fallback
      const nowIso = new Date().toISOString();
      const added: JobFeedJobRecord[] = rows.map((r, i) => ({
        id: r.id || `jf_local_${Date.now()}_${i}`,
        title: r.title || 'Untitled',
        company: r.company || sourceName,
        location: r.location || '',
        country: r.country || '',
        workMode: (r.workMode || '') as WorkMode,
        level: (r.level || '') as JobLevel,
        field: r.field || '',
        description: sanitizeJobHtml(r.description || ''),
        applyUrl: sanitizeApplyUrl(r.applyUrl || 'https://example.com'),
        source: sourceName,
        sourceJobId: r.sourceJobId || `csv_${Date.now()}_${i}`,
        postedAt: nowIso,
        importedAt: nowIso,
        expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
        status: r.flagged ? 'hidden' : 'active',
        flagged: Boolean(r.flagged),
        dedupeHash: computeDedupeHash(r.title || '', r.company || '', r.location || ''),
      }));
      applyNewState({ ...feedState, jobs: [...added, ...feedState.jobs] });
    }
  };

  const handleCreateManualJob = async (
    payload: Partial<JobFeedJobRecord> & { runAiCleanup?: boolean }
  ) => {
    try {
      await callServerMutation('/api/jobfeed/jobs', 'POST', payload);
    } catch {
      const nowIso = new Date().toISOString();
      const job: JobFeedJobRecord = {
        id: `jf_manual_${Date.now()}`,
        title: payload.title || 'Untitled',
        company: payload.company || 'Employer',
        location: payload.location || '',
        country: payload.country || '',
        workMode: payload.workMode || '',
        level: payload.level || '',
        field: payload.field || '',
        description: sanitizeJobHtml(payload.description || ''),
        applyUrl: sanitizeApplyUrl(payload.applyUrl || 'https://example.com'),
        source: 'Manual Entry',
        sourceJobId: `manual_${Date.now()}`,
        attribution: 'Source: Manual Entry',
        postedAt: nowIso,
        importedAt: nowIso,
        expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
        status: 'active',
        flagged: false,
      };
      applyNewState({ ...feedState, jobs: [job, ...feedState.jobs] });
    }
  };

  const handleUpdateJob = async (jobId: string, patch: Partial<JobFeedJobRecord>) => {
    try {
      await callServerMutation(`/api/jobfeed/jobs/${encodeURIComponent(jobId)}`, 'PATCH', patch);
    } catch {
      applyNewState({
        ...feedState,
        jobs: feedState.jobs.map((j) => (j.id === jobId ? { ...j, ...patch } : j)),
      });
    }
  };

  const handleBulkAction = async (
    ids: string[],
    action: 'hide' | 'activate' | 'delete' | 'clear_flag'
  ) => {
    try {
      await callServerMutation('/api/jobfeed/jobs/bulk', 'POST', { ids, action });
    } catch {
      const set = new Set(ids);
      const nextJobs =
        action === 'delete'
          ? feedState.jobs.filter((j) => !set.has(j.id))
          : feedState.jobs.map((j) => {
              if (!set.has(j.id)) return j;
              if (action === 'hide') return { ...j, status: 'hidden' as const };
              if (action === 'activate') return { ...j, status: 'active' as const, flagged: false };
              return { ...j, flagged: false };
            });
      applyNewState({ ...feedState, jobs: nextJobs });
    }
  };

  const handleRunGeminiCleanup = async (job: JobFeedJobRecord) => {
    try {
      await callServerMutation('/api/jobfeed/gemini-cleanup', 'POST', {
        jobId: job.id,
        title: job.title,
        description: job.description,
        location: job.location,
        workMode: job.workMode,
        level: job.level,
        field: job.field,
      });
    } catch (err: any) {
      setBannerError(err?.message || 'AI cleanup unavailable.');
    }
  };

  const handleUpdateSettings = async (patch: Partial<JobFeedSettings>) => {
    const merged: JobFeedSettings = {
      ...feedState.settings,
      ...patch,
      enabledAdapters: {
        ...feedState.settings.enabledAdapters,
        ...(patch.enabledAdapters || {}),
      },
    };
    applyNewState({ ...feedState, settings: merged });
    try {
      await callServerMutation('/api/jobfeed/settings', 'PATCH', merged);
    } catch {
      // already persisted to localStorage and Firestore fallback
    }
  };

  const isDark = feedState.settings.themeMode === 'dark';
  const primaryHex = feedState.settings.primaryColorHex || '#1D4ED8';

  const navItems: Array<{ id: JobFeedScreenId; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'sources', label: 'Sources', icon: <Database className="w-4 h-4" /> },
    { id: 'companies', label: 'Companies', icon: <Building2 className="w-4 h-4" /> },
    { id: 'jobs', label: 'Jobs', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'logs', label: 'Import Log', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'publish', label: 'Publish', icon: <Globe className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  // Google Sign-In Gate restricted to ADMIN_EMAIL
  if (!isAuthorized) {
    return (
      <div className={isDark ? 'dark' : ''}>
        <div
          data-testid="jobfeed-auth-gate"
          className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col justify-center items-center p-4"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                  style={{ backgroundColor: primaryHex }}
                >
                  JF
                </span>
                <div>
                  <h1 className="text-lg font-bold tracking-tight">
                    {feedState.settings.siteName || 'JobFeed Importer'}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Admin Ingestion & Publishing Console
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Toggle light or dark mode"
                onClick={() =>
                  handleUpdateSettings({ themeMode: isDark ? 'light' : 'dark' })
                }
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900 dark:text-white block">
                  Restricted Administrator Access
                </strong>
                Sign in with Google using the authorized admin account (
                <span className="font-mono font-semibold">{adminEmail}</span>).
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200"
              >
                {authError}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                data-testid="jobfeed-google-signin-btn"
                disabled={isSigningIn}
                onClick={handleGoogleSignIn}
                style={{ backgroundColor: primaryHex }}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                {isSigningIn ? 'Verifying Google Account...' : 'Sign in with Google'}
              </button>

              <button
                type="button"
                data-testid="jobfeed-admin-portal-signin-btn"
                onClick={onOpenAdminLoginModal}
                className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Sign in via Admin Console Session
              </button>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={onReturnMainSite}
                className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Nature Island Careers</span>
              </button>
              <span className="text-slate-400">Permitted Feeds Only</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={isDark ? 'dark' : ''}>
      <div
        data-testid="jobfeed-importer-root"
        className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col"
      >
        {/* Top Bar (3 concise zones: Brand, Action Controls, Profile) */}
        <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0"
                style={{ backgroundColor: primaryHex }}
              >
                JF
              </span>
              <div className="truncate">
                <h1 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {feedState.settings.siteName || 'JobFeed Importer'}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onReturnMainSite}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Main Job Board</span>
              </button>

              <button
                type="button"
                data-testid="jobfeed-theme-toggle"
                aria-label="Toggle light or dark theme"
                onClick={() =>
                  handleUpdateSettings({ themeMode: isDark ? 'light' : 'dark' })
                }
                className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800 text-xs">
                <span className="text-slate-600 dark:text-slate-400 font-mono truncate max-w-[180px]">
                  {googleAdminEmail || adminEmail}
                </span>
                {googleAdminEmail && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title="Sign out"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Horizontal Screen Switcher */}
          <nav
            aria-label="Mobile JobFeed Navigation"
            className="lg:hidden flex items-center gap-1 overflow-x-auto px-4 py-2 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold"
          >
            {navItems.map((item) => {
              const active = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveScreen(item.id)}
                  style={active ? { backgroundColor: primaryHex } : undefined}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Workspace Shell */}
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6 flex-1">
          {/* Desktop Left Sidebar */}
          <aside className="hidden lg:block w-56 shrink-0">
            <nav aria-label="JobFeed Navigation" className="space-y-1 sticky top-20">
              {navItems.map((item) => {
                const active = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`jobfeed-nav-${item.id}`}
                    onClick={() => setActiveScreen(item.id)}
                    style={
                      active
                        ? {
                            backgroundColor: isDark ? '#1e293b' : feedState.settings.surfaceTintHex || '#EFF6FF',
                            color: isDark ? '#93c5fd' : primaryHex,
                          }
                        : undefined
                    }
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? ''
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Active Screen */}
          <main className="flex-1 min-w-0 space-y-4">
            {bannerError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200"
              >
                {bannerError}
              </div>
            )}

            {isLoadingState ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Loading JobFeed Importer inventory...
              </div>
            ) : (
              <>
                {activeScreen === 'dashboard' && (
                  <JobFeedDashboard
                    stats={feedState.stats}
                    sources={feedState.sources}
                    primaryHex={primaryHex}
                    isRunningAll={isRunningAll}
                    onRunAllImports={handleRunAllImports}
                    onOpenScreen={(s) => setActiveScreen(s)}
                  />
                )}

                {activeScreen === 'sources' && (
                  <JobFeedSources
                    sources={feedState.sources}
                    settings={feedState.settings}
                    primaryHex={primaryHex}
                    onSaveSource={handleSaveSource}
                    onDeleteSource={handleDeleteSource}
                    onTestSource={handleTestSource}
                    onRunSource={handleRunSource}
                    onUploadMappedRows={handleUploadMappedRows}
                    onCreateManualJob={handleCreateManualJob}
                  />
                )}

                {activeScreen === 'companies' && (
                  <JobFeedCompanies
                    sources={feedState.sources}
                    jobs={feedState.jobs}
                    primaryHex={primaryHex}
                    onAddCompanyBoard={async (b) => {
                      await handleSaveSource({
                        name: b.name,
                        type: b.type,
                        enabled: true,
                        companyOrToken: b.companyOrToken,
                        termsUrl:
                          b.type === 'greenhouse'
                            ? 'https://developers.greenhouse.io/job-board.html'
                            : b.type === 'lever'
                              ? 'https://hire.lever.co/developer/documentation'
                              : 'https://developers.ashbyhq.com/docs/public-job-posting-api',
                        attributionText: `Source: ${b.name} (${b.type} public board)`,
                      });
                    }}
                    onFetchNow={handleRunSource}
                  />
                )}

                {activeScreen === 'jobs' && (
                  <JobFeedJobsTable
                    jobs={feedState.jobs}
                    primaryHex={primaryHex}
                    onUpdateJob={handleUpdateJob}
                    onBulkAction={handleBulkAction}
                    onRunGeminiCleanup={handleRunGeminiCleanup}
                  />
                )}

                {activeScreen === 'logs' && (
                  <JobFeedImportLog
                    logs={feedState.logs}
                    primaryHex={primaryHex}
                    onRetryFailed={handleRetryFailedLog}
                  />
                )}

                {activeScreen === 'publish' && (
                  <JobFeedPublish jobs={feedState.jobs} primaryHex={primaryHex} />
                )}

                {activeScreen === 'settings' && (
                  <JobFeedSettingsScreen
                    settings={feedState.settings}
                    adminEmail={adminEmail}
                    geminiConfigured={geminiConfigured}
                    onUpdateSettings={handleUpdateSettings}
                  />
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
