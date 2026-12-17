import React from 'react';
import {
  BrandThemePresetId,
  JobFeedSettings,
  SourceAdapterType,
} from '../../types/jobfeed';
import { ADAPTER_CATALOG, BRAND_THEME_PRESETS } from '../../services/jobfeedService';
import { Moon, Palette, ShieldCheck, Sun } from 'lucide-react';

interface JobFeedSettingsProps {
  settings: JobFeedSettings;
  adminEmail: string;
  geminiConfigured: boolean;
  onUpdateSettings: (patch: Partial<JobFeedSettings>) => Promise<void>;
}

export const JobFeedSettingsScreen: React.FC<JobFeedSettingsProps> = ({
  settings,
  adminEmail,
  geminiConfigured,
  onUpdateSettings,
}) => {
  const handleToggleAdapter = async (type: SourceAdapterType) => {
    await onUpdateSettings({
      enabledAdapters: {
        ...settings.enabledAdapters,
        [type]: !settings.enabledAdapters[type],
      },
    });
  };

  return (
    <div data-testid="jobfeed-settings-screen" className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Workspace Settings & Adapter Controls
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Customize the neutral blue-and-white brand theme, switch Light/Dark mode, configure schedules, and toggle adapters.
        </p>
      </div>

      {/* Appearance & Brand Theme */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Theme & Neutral Blue-and-White Brand Palette
            </h3>
          </div>

          <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => onUpdateSettings({ themeMode: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                settings.themeMode === 'light'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ themeMode: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                settings.themeMode === 'dark'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(Object.keys(BRAND_THEME_PRESETS) as BrandThemePresetId[]).map((presetKey) => {
            const preset = BRAND_THEME_PRESETS[presetKey];
            const isActive = settings.brandThemePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    brandThemePreset: preset.id,
                    primaryColorHex: preset.primaryHex,
                    surfaceTintHex: preset.surfaceTintHex,
                  })
                }
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  isActive
                    ? 'border-blue-600 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <span
                  className="w-8 h-8 rounded-lg shrink-0 border border-slate-300 dark:border-slate-600"
                  style={{ backgroundColor: preset.primaryHex }}
                />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {preset.label}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {preset.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Workspace Brand Title
            </label>
            <input
              type="text"
              value={settings.siteName}
              onChange={(e) => onUpdateSettings({ siteName: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Custom Accent Color (Hex)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={settings.primaryColorHex || '#1D4ED8'}
                onChange={(e) => onUpdateSettings({ primaryColorHex: e.target.value })}
                className="h-9 w-12 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
              />
              <input
                type="text"
                value={settings.primaryColorHex}
                onChange={(e) => onUpdateSettings({ primaryColorHex: e.target.value })}
                className="flex-1 px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Import Schedule & Gemini Cleanup */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Import Engine & Optional Gemini Cleanup
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                Scheduled Auto-Import
              </span>
              <input
                type="checkbox"
                checked={settings.scheduleEnabled}
                onChange={(e) => onUpdateSettings({ scheduleEnabled: e.target.checked })}
              />
            </div>
            <select
              value={settings.scheduleCadence}
              onChange={(e) => onUpdateSettings({ scheduleCadence: e.target.value as any })}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            >
              <option value="daily">Daily (Default — every 24h)</option>
              <option value="12h">Every 12 hours</option>
              <option value="manual">Manual runs only</option>
            </select>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Expired jobs not seen at source are marked expired and automatically hidden after 7 days.
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                Optional Gemini 2.5 Flash Cleanup
              </span>
              <input
                type="checkbox"
                checked={settings.aiCleanupEnabled}
                onChange={(e) => onUpdateSettings({ aiCleanupEnabled: e.target.checked })}
              />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Tags field, seniority level, work mode, and writes a 2-sentence summary only. Never invents salary, location, or company details.
            </p>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Server Gemini key: {geminiConfigured ? 'Configured on server' : 'Not set (rule-based fallback active)'}
            </div>
          </div>
        </div>
      </section>

      {/* Source Adapter Toggles */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Enable / Disable Source Adapters
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ADAPTER_CATALOG.map((adapter) => {
            const active = settings.enabledAdapters[adapter.type] ?? true;
            return (
              <label
                key={adapter.type}
                className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {adapter.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {adapter.category}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => handleToggleAdapter(adapter.type)}
                />
              </label>
            );
          })}
        </div>
      </section>

      {/* Admin Access Restriction */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
        <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
        <div>
          <strong className="text-slate-900 dark:text-white block">
            Admin Access Policy (`ADMIN_EMAIL`)
          </strong>
          Google Sign-In for JobFeed Importer is restricted on both the client gate and server APIs to{' '}
          <span className="font-mono font-semibold text-slate-900 dark:text-white">{adminEmail}</span>.
        </div>
      </section>
    </div>
  );
};
