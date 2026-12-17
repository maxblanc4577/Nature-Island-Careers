import React, { useState } from 'react';
import {
  JobFeedJobRecord,
  JobFeedSettings,
  JobFeedSourceConfig,
  SourceAdapterType,
} from '../../types/jobfeed';
import { ADAPTER_CATALOG } from '../../services/jobfeedService';
import {
  applyColumnMappingToRows,
  checkSourceSupportNotice,
  parseCsvRows,
} from '../../utils/jobfeedSanitizer';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Lock,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';

interface JobFeedSourcesProps {
  sources: JobFeedSourceConfig[];
  settings: JobFeedSettings;
  primaryHex: string;
  onSaveSource: (payload: Record<string, any>) => Promise<void>;
  onDeleteSource: (id: string) => Promise<void>;
  onTestSource: (id: string) => Promise<{ ok: boolean; count: number; message: string }>;
  onRunSource: (id: string) => Promise<void>;
  onUploadMappedRows: (rows: Partial<JobFeedJobRecord>[], sourceName: string) => Promise<void>;
  onCreateManualJob: (payload: Partial<JobFeedJobRecord> & { runAiCleanup?: boolean }) => Promise<void>;
}

const JOB_FIELD_OPTIONS = [
  { key: 'title', label: 'Job Title (Required)' },
  { key: 'company', label: 'Company (Required)' },
  { key: 'applyUrl', label: 'Original Apply URL (Required)' },
  { key: 'location', label: 'Location' },
  { key: 'country', label: 'Country' },
  { key: 'workMode', label: 'Work Mode (remote/hybrid/on-site)' },
  { key: 'level', label: 'Seniority Level' },
  { key: 'field', label: 'Category / Field' },
  { key: 'salaryMin', label: 'Salary Min' },
  { key: 'salaryMax', label: 'Salary Max' },
  { key: 'salaryCurrency', label: 'Salary Currency' },
  { key: 'description', label: 'Description' },
  { key: 'sourceJobId', label: 'Source Job ID' },
];

export const JobFeedSources: React.FC<JobFeedSourcesProps> = ({
  sources,
  settings,
  primaryHex,
  onSaveSource,
  onDeleteSource,
  onTestSource,
  onRunSource,
  onUploadMappedRows,
  onCreateManualJob,
}) => {
  const [activeMode, setActiveMode] = useState<'list' | 'add' | 'upload' | 'manual'>('list');
  const [selectedType, setSelectedType] = useState<SourceAdapterType>('greenhouse');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [companyOrToken, setCompanyOrToken] = useState('');
  const [feedUrl, setFeedUrl] = useState('');
  const [country, setCountry] = useState('US');
  const [attributionText, setAttributionText] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [appIdInput, setAppIdInput] = useState('');
  const [userAgentInput, setUserAgentInput] = useState('');

  // Permissioned partner feed gate
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [grantedBy, setGrantedBy] = useState('');
  const [grantedDate, setGrantedDate] = useState('');

  // CSV / Feed Upload state
  const [csvSourceName, setCsvSourceName] = useState('Uploaded Feed');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});

  // Manual single-job entry state
  const [manualTitle, setManualTitle] = useState('');
  const [manualCompany, setManualCompany] = useState('');
  const [manualLocation, setManualLocation] = useState('');
  const [manualCountry, setManualCountry] = useState('');
  const [manualWorkMode, setManualWorkMode] = useState<'remote' | 'hybrid' | 'on-site' | ''>('remote');
  const [manualLevel, setManualLevel] = useState<'Internship' | 'Entry level' | 'Mid' | 'Senior' | 'Lead' | ''>('Mid');
  const [manualField, setManualField] = useState('');
  const [manualApplyUrl, setManualApplyUrl] = useState('');
  const [manualDescription, setManualDescription] = useState('');
  const [manualRunAi, setManualRunAi] = useState(true);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [statusMessage, setStatusMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selectedMeta = ADAPTER_CATALOG.find((c) => c.type === selectedType) || ADAPTER_CATALOG[0];

  const resetAddForm = (nextType: SourceAdapterType = 'greenhouse') => {
    const meta = ADAPTER_CATALOG.find((c) => c.type === nextType) || ADAPTER_CATALOG[0];
    setEditingId(null);
    setSelectedType(nextType);
    setName('');
    setCompanyOrToken('');
    setFeedUrl('');
    setCountry('US');
    setAttributionText(meta.attributionDefault);
    setApiKeyInput('');
    setAppIdInput('');
    setUserAgentInput('');
    setPermissionGranted(false);
    setGrantedBy('');
    setGrantedDate('');
    setStatusMessage(null);
  };

  const handleEditSource = (src: JobFeedSourceConfig) => {
    setEditingId(src.id);
    setSelectedType(src.type);
    setName(src.name);
    setCompanyOrToken(src.companyOrToken || '');
    setFeedUrl(src.feedUrl || '');
    setCountry(src.country || '');
    setAttributionText(src.attributionText || '');
    setPermissionGranted(Boolean(src.permission?.granted));
    setGrantedBy(src.permission?.grantedBy || '');
    setGrantedDate(src.permission?.grantedDate || '');
    setActiveMode('add');
    setStatusMessage(null);
  };

  const handleSubmitSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const support = checkSourceSupportNotice(feedUrl || companyOrToken || name, selectedType);
    if (!support.supported) {
      setStatusMessage({ type: 'error', text: support.message || 'Not supported.' });
      return;
    }

    if (
      selectedType === 'permissioned' &&
      (!permissionGranted || !grantedBy.trim() || !grantedDate.trim())
    ) {
      setStatusMessage({
        type: 'error',
        text: 'Permissioned feed remains locked until written permission, granter name, and approval date are recorded.',
      });
      return;
    }

    const providerCredentials: Record<string, string> = {};
    if (selectedType === 'adzuna') {
      if (appIdInput.trim()) providerCredentials.adzunaAppId = appIdInput.trim();
      if (apiKeyInput.trim()) providerCredentials.adzunaAppKey = apiKeyInput.trim();
    } else if (selectedType === 'usajobs') {
      if (apiKeyInput.trim()) providerCredentials.usajobsApiKey = apiKeyInput.trim();
      if (userAgentInput.trim()) providerCredentials.usajobsUserAgent = userAgentInput.trim();
    } else if (selectedType === 'remotive' && apiKeyInput.trim()) {
      providerCredentials.remotiveApiKey = apiKeyInput.trim();
    }

    try {
      setBusyId('saving');
      await onSaveSource({
        id: editingId || undefined,
        name: name.trim() || `${selectedMeta.label}${companyOrToken ? ` · ${companyOrToken}` : ''}`,
        type: selectedType,
        enabled: true,
        companyOrToken: companyOrToken.trim() || undefined,
        feedUrl: feedUrl.trim() || undefined,
        country: country.trim() || undefined,
        termsUrl: selectedMeta.termsUrl,
        attributionText: attributionText.trim() || selectedMeta.attributionDefault,
        permission:
          selectedType === 'permissioned'
            ? {
                granted: permissionGranted,
                grantedBy: grantedBy.trim(),
                grantedDate: grantedDate.trim(),
              }
            : undefined,
        providerCredentials: Object.keys(providerCredentials).length > 0 ? providerCredentials : undefined,
      });
      setStatusMessage({ type: 'success', text: 'Source configuration saved.' });
      setActiveMode('list');
      resetAddForm();
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err?.message || 'Unable to save source.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMessage(null);
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text);
        const list = Array.isArray(parsed) ? parsed : parsed.jobs || parsed.items || [];
        if (!Array.isArray(list) || list.length === 0) {
          setStatusMessage({ type: 'error', text: 'JSON file does not contain any job array records.' });
          return;
        }
        const headers = Object.keys(list[0] || {});
        setCsvHeaders(headers);
        setCsvRows(
          list.slice(0, 200).map((row: any) =>
            Object.fromEntries(headers.map((h) => [h, String(row[h] ?? '')]))
          )
        );
      } else {
        const parsed = parseCsvRows(text);
        if (parsed.headers.length === 0 || parsed.rows.length === 0) {
          setStatusMessage({ type: 'error', text: 'Uploaded CSV file has no readable header or data rows. Export Excel sheets as UTF-8 CSV before uploading.' });
          return;
        }
        setCsvHeaders(parsed.headers);
        setCsvRows(parsed.rows);
        const autoMap: Record<string, string> = {};
        parsed.headers.forEach((h) => {
          const lower = h.toLowerCase();
          if (lower.includes('title')) autoMap.title = h;
          if (lower.includes('company') || lower.includes('employer')) autoMap.company = h;
          if (lower.includes('url') || lower.includes('link') || lower.includes('apply')) autoMap.applyUrl = h;
          if (lower.includes('location') || lower.includes('city')) autoMap.location = h;
          if (lower.includes('country')) autoMap.country = h;
          if (lower.includes('mode') || lower.includes('remote')) autoMap.workMode = h;
          if (lower.includes('level') || lower.includes('seniority')) autoMap.level = h;
          if (lower.includes('field') || lower.includes('category')) autoMap.field = h;
          if (lower.includes('desc')) autoMap.description = h;
        });
        setColumnMapping(autoMap);
      }
      setCsvSourceName(file.name.replace(/\.[^.]+$/, ''));
    } catch {
      setStatusMessage({ type: 'error', text: 'Unable to parse uploaded file. Check UTF-8 CSV or JSON syntax.' });
    }
  };

  const handleImportMappedCsv = async () => {
    setStatusMessage(null);
    const mapped = applyColumnMappingToRows(csvRows, columnMapping, csvSourceName);
    if (mapped.length === 0) {
      setStatusMessage({
        type: 'error',
        text: 'No valid rows produced. Map at least Title, Company, and Original Apply URL.',
      });
      return;
    }
    try {
      setBusyId('upload');
      await onUploadMappedRows(mapped, csvSourceName);
      setStatusMessage({ type: 'success', text: `Imported ${mapped.length} normalized listings from file.` });
      setCsvHeaders([]);
      setCsvRows([]);
      setActiveMode('list');
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err?.message || 'Upload failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    try {
      setBusyId('manual');
      await onCreateManualJob({
        title: manualTitle,
        company: manualCompany,
        location: manualLocation,
        country: manualCountry,
        workMode: manualWorkMode,
        level: manualLevel,
        field: manualField,
        applyUrl: manualApplyUrl,
        description: manualDescription,
        runAiCleanup: manualRunAi && settings.aiCleanupEnabled,
      });
      setStatusMessage({ type: 'success', text: 'Manual job published and indexed.' });
      setManualTitle('');
      setManualCompany('');
      setManualApplyUrl('');
      setManualDescription('');
      setActiveMode('list');
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err?.message || 'Failed to add manual listing.' });
    } finally {
      setBusyId(null);
    }
  };

  const isPermissionedFeedBlocked =
    selectedType === 'permissioned' &&
    (!permissionGranted || !grantedBy.trim() || !grantedDate.trim());

  return (
    <div data-testid="jobfeed-sources-screen" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Permitted Job Sources & Adapters
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Configure official APIs, company ATS boards, RSS/CSV feeds, and licensed partner feeds. HTML scraping is strictly blocked.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              resetAddForm('greenhouse');
              setActiveMode('add');
            }}
            style={{ backgroundColor: primaryHex }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Source</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMode(activeMode === 'upload' ? 'list' : 'upload')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>CSV / Feed Upload</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMode(activeMode === 'manual' ? 'list' : 'manual')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Manual Job</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            statusMessage.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200'
              : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
          }`}
        >
          {statusMessage.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* ADD / EDIT SOURCE PANEL */}
      {activeMode === 'add' && (
        <form
          onSubmit={handleSubmitSource}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {editingId ? 'Edit Job Source' : 'Connect Permitted Job Source'}
            </h3>
            <button
              type="button"
              onClick={() => setActiveMode('list')}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Adapter Type
              </label>
              <select
                value={selectedType}
                disabled={Boolean(editingId)}
                onChange={(e) => resetAddForm(e.target.value as SourceAdapterType)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {ADAPTER_CATALOG.filter((c) => c.type !== 'manual' && c.type !== 'csv').map((adapter) => (
                  <option key={adapter.type} value={adapter.type} disabled={!settings.enabledAdapters[adapter.type]}>
                    {adapter.category}: {adapter.label}
                    {!settings.enabledAdapters[adapter.type] ? ' (Disabled in Settings)' : ''}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {selectedMeta.summary}{' '}
                <a
                  href={selectedMeta.termsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 dark:text-blue-400 underline inline-flex items-center gap-0.5"
                >
                  Terms & Attribution <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`e.g. ${selectedMeta.label}`}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Adapter-specific fields */}
          {(selectedType === 'greenhouse' || selectedType === 'lever' || selectedType === 'ashby') && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Company Name or Public Board Token *
              </label>
              <input
                type="text"
                required
                value={companyOrToken}
                onChange={(e) => setCompanyOrToken(e.target.value)}
                placeholder="e.g. waitukubulicleantech or https://boards.greenhouse.io/company"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          )}

          {selectedType === 'permissioned' && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-3">
              <div className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong className="block">Written Permission Gate (Required for Partner Feeds)</strong>
                  <span>
                    Partner feed fields stay disabled until written permission is confirmed and logged with granter and approval date.
                  </span>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="permissioned-feed-checkbox"
                  checked={permissionGranted}
                  onChange={(e) => setPermissionGranted(e.target.checked)}
                  className="rounded border-slate-400"
                />
                <span>I have written permission or a license to use this data</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Who Granted Permission *
                  </label>
                  <input
                    type="text"
                    required
                    data-testid="permissioned-granted-by"
                    value={grantedBy}
                    onChange={(e) => setGrantedBy(e.target.value)}
                    placeholder="e.g. FirstJobKit Partnerships Team"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Approval Date *
                  </label>
                  <input
                    type="date"
                    required
                    data-testid="permissioned-granted-date"
                    value={grantedDate}
                    onChange={(e) => setGrantedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {(selectedType === 'rss' || selectedType === 'json' || selectedType === 'permissioned') && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Feed Endpoint URL *
              </label>
              <input
                type="url"
                required
                disabled={isPermissionedFeedBlocked}
                data-testid="feed-url-input"
                value={feedUrl}
                onChange={(e) => setFeedUrl(e.target.value)}
                placeholder={
                  isPermissionedFeedBlocked
                    ? 'Tick written permission box & record granter/date to unlock'
                    : 'https://partner.example.com/jobs.json'
                }
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
          )}

          {(selectedType === 'adzuna' || selectedType === 'usajobs' || selectedType === 'remotive') && (
            <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 space-y-3">
              <div className="text-xs text-slate-700 dark:text-slate-300">
                Credentials are posted only to the server vault or read from server environment variables — never stored in browser public state.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedType === 'adzuna' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Adzuna App ID
                    </label>
                    <input
                      type="text"
                      value={appIdInput}
                      onChange={(e) => setAppIdInput(e.target.value)}
                      placeholder="ADZUNA_APP_ID"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {selectedType === 'remotive' ? 'Partner API Key (Optional)' : 'Provider API Key'}
                  </label>
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="Stored server-side only"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                {selectedType === 'usajobs' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      USAJobs User-Agent Email
                    </label>
                    <input
                      type="text"
                      value={userAgentInput}
                      onChange={(e) => setUserAgentInput(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Default Country (Optional)
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="US, CA, GB, Dominica"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Required Attribution Line
              </label>
              <input
                type="text"
                value={attributionText}
                onChange={(e) => setAttributionText(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setActiveMode('list')}
              className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === 'saving' || isPermissionedFeedBlocked}
              style={{ backgroundColor: primaryHex }}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Save Source'}
            </button>
          </div>
        </form>
      )}

      {/* CSV / FEED FILE UPLOAD & COLUMN MAPPER */}
      {activeMode === 'upload' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              CSV / JSON File Import & Column Mapping
            </h3>
            <button
              type="button"
              onClick={() => setActiveMode('list')}
              className="text-xs font-semibold text-slate-500 cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Source Attribution Name
              </label>
              <input
                type="text"
                value={csvSourceName}
                onChange={(e) => setCsvSourceName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Choose UTF-8 CSV or JSON File
              </label>
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                onChange={handleFileUpload}
                className="block w-full text-xs text-slate-700 dark:text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-slate-300 dark:file:border-slate-700 file:bg-slate-50 dark:file:bg-slate-800 file:text-xs file:font-semibold cursor-pointer"
              />
            </div>
          </div>

          {csvHeaders.length > 0 && (
            <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Detected {csvRows.length} rows. Map source columns to normalized JobRecord fields:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {JOB_FIELD_OPTIONS.map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {field.label}
                    </label>
                    <select
                      value={columnMapping[field.key] || ''}
                      onChange={(e) =>
                        setColumnMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    >
                      <option value="">-- Leave Empty --</option>
                      {csvHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={busyId === 'upload'}
                  onClick={handleImportMappedCsv}
                  style={{ backgroundColor: primaryHex }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Import Mapped Rows</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MANUAL JOB ENTRY FORM */}
      {activeMode === 'manual' && (
        <form
          onSubmit={handleManualSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Manual Single-Job Entry
            </h3>
            <button
              type="button"
              onClick={() => setActiveMode('list')}
              className="text-xs font-semibold text-slate-500 cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Job Title *
              </label>
              <input
                type="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Company *
              </label>
              <input
                type="text"
                required
                value={manualCompany}
                onChange={(e) => setManualCompany(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Original Apply URL *
              </label>
              <input
                type="url"
                required
                value={manualApplyUrl}
                onChange={(e) => setManualApplyUrl(e.target.value)}
                placeholder="https://employer.com/careers/role"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Location
              </label>
              <input
                type="text"
                value={manualLocation}
                onChange={(e) => setManualLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Country
              </label>
              <input
                type="text"
                value={manualCountry}
                onChange={(e) => setManualCountry(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Work Mode / Level
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={manualWorkMode}
                  onChange={(e) => setManualWorkMode(e.target.value as any)}
                  className="px-2 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="">Unknown</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="on-site">On-site</option>
                </select>
                <select
                  value={manualLevel}
                  onChange={(e) => setManualLevel(e.target.value as any)}
                  className="px-2 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="">Unknown</option>
                  <option value="Internship">Internship</option>
                  <option value="Entry level">Entry level</option>
                  <option value="Mid">Mid</option>
                  <option value="Senior">Senior</option>
                  <option value="Lead">Lead</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Field / Category
            </label>
            <input
              type="text"
              value={manualField}
              onChange={(e) => setManualField(e.target.value)}
              placeholder="e.g. Software Engineering, Clean Energy"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Description (Sanitized on save)
            </label>
            <textarea
              rows={4}
              value={manualDescription}
              onChange={(e) => setManualDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={manualRunAi}
                onChange={(e) => setManualRunAi(e.target.checked)}
              />
              <span>Optional Gemini cleanup (classification & 2-sentence summary only; never invents data)</span>
            </label>
            <button
              type="submit"
              disabled={busyId === 'manual'}
              style={{ backgroundColor: primaryHex }}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              Publish Job Record
            </button>
          </div>
        </form>
      )}

      {/* CONFIGURED SOURCES LIST */}
      <div className="space-y-3">
        {sources.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No sources configured yet. Add a permitted job board, API, or feed above.
          </div>
        ) : (
          sources.map((src) => {
            const testResult = testResults[src.id];
            return (
              <div
                key={src.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {src.name}
                      </h4>
                      <span className="text-xs font-mono uppercase text-blue-700 dark:text-blue-400">
                        {src.type}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span
                        className={`text-xs font-semibold ${
                          src.enabled
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {src.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                      {src.companyOrToken && <span>Board: {src.companyOrToken}</span>}
                      {src.feedUrl && <span className="truncate max-w-xs">{src.feedUrl}</span>}
                      <a
                        href={src.termsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                      >
                        Terms & Attribution <ExternalLink className="w-3 h-3" />
                      </a>
                      <span>{src.attributionText}</span>
                    </div>

                    {src.permission?.granted && (
                      <div className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>
                          Permission recorded by {src.permission.grantedBy} on {src.permission.grantedDate}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSaveSource({ ...src, enabled: !src.enabled })}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {src.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === `test_${src.id}`}
                      onClick={async () => {
                        setBusyId(`test_${src.id}`);
                        const res = await onTestSource(src.id);
                        setTestResults((prev) => ({ ...prev, [src.id]: res }));
                        setBusyId(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {busyId === `test_${src.id}` ? 'Testing...' : 'Test connection'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === `run_${src.id}`}
                      onClick={async () => {
                        setBusyId(`run_${src.id}`);
                        await onRunSource(src.id);
                        setBusyId(null);
                      }}
                      style={{ backgroundColor: primaryHex }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                    >
                      {busyId === `run_${src.id}` ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>Fetch now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditSource(src)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Edit
                    </button>

                    {confirmDeleteId === src.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteSource(src.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-slate-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete source ${src.name}`}
                        onClick={() => setConfirmDeleteId(src.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {testResult && (
                  <div
                    className={`text-xs p-2.5 rounded-lg border ${
                      testResult.ok
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
                        : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200'
                    }`}
                  >
                    {testResult.message}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
