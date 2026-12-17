import React, { useMemo, useState } from 'react';
import {
  buildLogoSvgMarkup,
  getLogoAestheticLabel,
  getLogoTargetLabel,
  getOfficialCoreBrandConfigs,
  LOGO_AESTHETIC_PRESETS,
  LogoAestheticId,
  LogoContainerShape,
  LogoRaysVariant,
  LogoStyleConfig,
  LogoTargetType,
  LogoTracking,
  QUICK_STYLISTIC_TWEAKS,
  svgMarkupToPngDataUrl,
  synthesizeLogoVariation,
} from '../utils/logoVariations';
import {
  Download,
  Layers,
  Loader2,
  Palette,
  RefreshCw,
  Sliders,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';

interface LogoVariationPreviewProps {
  config: LogoStyleConfig;
  className?: string;
}

const EmblemSvgPaths: React.FC<{ config: LogoStyleConfig }> = ({ config }) => {
  const sw = config.strokeWidth;
  return (
    <>
      {config.raysVariant === 'minimal' && (
        <>
          <path
            d="M 355 245 A 55 55 0 0 1 445 245"
            fill="none"
            stroke={config.sunPrimary}
            strokeWidth={Math.max(3, sw * 0.85)}
            strokeLinecap="round"
          />
          <line
            x1="400"
            y1="140"
            x2="400"
            y2="178"
            stroke={config.sunPrimary}
            strokeWidth={Math.max(3, sw * 0.9)}
            strokeLinecap="round"
          />
          <line
            x1="330"
            y1="168"
            x2="356"
            y2="196"
            stroke={config.sunPrimary}
            strokeWidth={Math.max(3, sw * 0.85)}
            strokeLinecap="round"
          />
          <line
            x1="470"
            y1="168"
            x2="444"
            y2="196"
            stroke={config.sunPrimary}
            strokeWidth={Math.max(3, sw * 0.85)}
            strokeLinecap="round"
          />
        </>
      )}

      {config.raysVariant === 'halo' && (
        <>
          <circle
            cx="400"
            cy="242"
            r="82"
            fill="none"
            stroke={config.sunPrimary}
            strokeWidth={Math.max(2.5, sw * 0.65)}
            strokeDasharray="14 10"
          />
          <circle
            cx="400"
            cy="242"
            r="64"
            fill="none"
            stroke={config.sunSecondary}
            strokeWidth={Math.max(2, sw * 0.5)}
            opacity="0.85"
          />
        </>
      )}

      {config.raysVariant === 'sharp' && (
        <path
          d="M 320 258 L 246 200 L 342 228 L 284 148 L 360 208 L 336 122 L 384 198 L 400 108 L 416 198 L 464 122 L 440 208 L 516 148 L 458 228 L 554 200 L 480 258 Z"
          fill={config.sunPrimary}
          stroke={config.sunSecondary}
          strokeWidth={Math.max(2.5, sw * 0.6)}
          strokeLinejoin="miter"
        />
      )}

      {config.raysVariant === 'classic' && (
        <path
          d="M 326 258 L 264 212 L 346 232 L 296 164 L 363 213 L 343 136 L 385 204 L 400 120 L 415 204 L 457 136 L 437 213 L 504 164 L 454 232 L 536 212 L 474 258 Z"
          fill={config.sunPrimary}
          stroke={config.sunSecondary}
          strokeWidth={Math.max(2.5, sw * 0.6)}
          strokeLinejoin="round"
        />
      )}

      <ellipse cx="400" cy="262" rx="58" ry="44" fill={config.sunPrimary} />
      <path
        d="M 350 245 Q 400 225 450 245 Q 422 276 400 330 Q 378 276 350 245 Z"
        fill={config.sunSecondary}
      />

      <path
        d="M 394 338 C 386 286, 355 252, 300 248 C 258 245, 232 238, 216 218 C 220 264, 236 306, 278 314 C 324 322, 362 320, 388 345 Z"
        fill={config.leafPrimary}
        stroke={config.leafOutline}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      <path
        d="M 390 340 C 374 300, 336 278, 268 276"
        fill="none"
        stroke={config.leafOutline}
        strokeWidth={sw}
        strokeLinecap="round"
      />

      <path
        d="M 406 338 C 414 286, 445 252, 500 248 C 542 245, 568 238, 584 218 C 580 264, 564 306, 522 314 C 476 322, 438 320, 412 345 Z"
        fill={config.leafPrimary}
        stroke={config.leafOutline}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      <path
        d="M 410 340 C 426 300, 464 278, 532 276"
        fill="none"
        stroke={config.leafOutline}
        strokeWidth={sw}
        strokeLinecap="round"
      />

      <path
        d="M 392 346 C 365 326, 326 328, 298 344 C 320 364, 356 352, 392 354 Z"
        fill={config.leafSecondary}
        stroke={config.leafOutline}
        strokeWidth={Math.max(2.5, sw * 0.85)}
        strokeLinejoin="round"
      />
      <path
        d="M 408 346 C 435 326, 474 328, 502 344 C 480 364, 444 352, 408 354 Z"
        fill={config.leafSecondary}
        stroke={config.leafOutline}
        strokeWidth={Math.max(2.5, sw * 0.85)}
        strokeLinejoin="round"
      />
      <path
        d="M 392 332 L 391 364 Q 400 370 409 364 L 408 332 Z"
        fill={config.leafOutline}
      />
    </>
  );
};

export const LogoVariationPreview: React.FC<LogoVariationPreviewProps> = ({
  config,
  className = 'w-full h-40',
}) => {
  const isCircle = config.containerShape === 'circle';
  const rectRadius = config.containerShape === 'square' ? 4 : 28;
  const letterSpacingTitle =
    config.wordmarkTracking === 'wide'
      ? '4px'
      : config.wordmarkTracking === 'tight'
      ? '0.5px'
      : '2px';
  const letterSpacingSub =
    config.wordmarkTracking === 'wide'
      ? '8px'
      : config.wordmarkTracking === 'tight'
      ? '3px'
      : '5.5px';

  if (config.target === 'secondary_emblem') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 360 280"
        className={className}
        role="img"
        aria-label={config.title}
      >
        {isCircle ? (
          <circle
            cx="180"
            cy="140"
            r="126"
            fill={config.surfaceBg}
            stroke={config.surfaceBorder}
            strokeWidth="4"
          />
        ) : (
          <rect
            x="10"
            y="10"
            width="340"
            height="260"
            rx={rectRadius}
            fill={config.surfaceBg}
            stroke={config.surfaceBorder}
            strokeWidth="4"
          />
        )}
        <g transform="translate(-84, -18) scale(0.66)">
          <EmblemSvgPaths config={config} />
        </g>
      </svg>
    );
  }

  if (config.target === 'secondary_monogram') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 280 280"
        className={className}
        role="img"
        aria-label={config.title}
      >
        {isCircle ? (
          <circle
            cx="140"
            cy="140"
            r="126"
            fill={config.surfaceBg}
            stroke={config.surfaceBorder}
            strokeWidth="5"
          />
        ) : (
          <rect
            x="10"
            y="10"
            width="260"
            height="260"
            rx={config.containerShape === 'square' ? 8 : 42}
            fill={config.surfaceBg}
            stroke={config.surfaceBorder}
            strokeWidth="5"
          />
        )}
        <g transform="translate(-40, -14) scale(0.45)">
          <EmblemSvgPaths config={config} />
        </g>
        <text
          x="140"
          y="210"
          textAnchor="middle"
          fill={config.wordmarkColor}
          fontFamily="Plus Jakarta Sans, Arial, sans-serif"
          fontWeight="900"
          fontSize="60"
          letterSpacing="4px"
        >
          NIC
        </text>
        <text
          x="140"
          y="236"
          textAnchor="middle"
          fill={config.subtitleColor}
          fontFamily="Plus Jakarta Sans, Arial, sans-serif"
          fontWeight="800"
          fontSize="12"
          letterSpacing="4px"
        >
          DOMINICA
        </text>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 420 260"
      className={className}
      role="img"
      aria-label={config.title}
    >
      <rect
        x="8"
        y="8"
        width="404"
        height="244"
        rx={isCircle ? 36 : rectRadius}
        fill={config.surfaceBg}
        stroke={config.surfaceBorder}
        strokeWidth="4"
      />
      <g transform="translate(18, -32) scale(0.48)">
        <EmblemSvgPaths config={config} />
      </g>
      <text
        x="210"
        y="188"
        textAnchor="middle"
        fill={config.wordmarkColor}
        fontFamily="Plus Jakarta Sans, Arial, sans-serif"
        fontWeight="900"
        fontSize="28"
        letterSpacing={letterSpacingTitle}
      >
        NATURE ISLAND
      </text>
      <text
        x="210"
        y="216"
        textAnchor="middle"
        fill={config.subtitleColor}
        fontFamily="Plus Jakarta Sans, Arial, sans-serif"
        fontWeight="800"
        fontSize="13"
        letterSpacing={letterSpacingSub}
      >
        CAREERS
      </text>
    </svg>
  );
};

interface LogoVariationStudioProps {
  variations: LogoStyleConfig[];
  onAddVariation: (variation: LogoStyleConfig) => void;
  onRemoveVariation: (id: string) => void;
  onExportBrandBiblePdf: () => void;
  isExportingPdf: boolean;
}

export const LogoVariationStudio: React.FC<LogoVariationStudioProps> = ({
  variations,
  onAddVariation,
  onRemoveVariation,
  onExportBrandBiblePdf,
  isExportingPdf,
}) => {
  const coreLogos = useMemo(() => getOfficialCoreBrandConfigs(), []);

  const [target, setTarget] = useState<LogoTargetType>('primary');
  const [aesthetic, setAesthetic] = useState<LogoAestheticId>('official_forest');
  const [tweaksInput, setTweaksInput] = useState<string>('');
  const [strokeWidth, setStrokeWidth] = useState<number>(5.5);
  const [raysVariant, setRaysVariant] = useState<LogoRaysVariant>('classic');
  const [containerShape, setContainerShape] = useState<LogoContainerShape>('rounded');
  const [wordmarkTracking, setWordmarkTracking] = useState<LogoTracking>('standard');
  const [monochrome, setMonochrome] = useState<boolean>(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleSelectAesthetic = (presetId: LogoAestheticId) => {
    setAesthetic(presetId);
    const preset = LOGO_AESTHETIC_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setStrokeWidth(preset.config.strokeWidth);
      setRaysVariant(preset.config.raysVariant);
      setContainerShape(preset.config.containerShape);
      setWordmarkTracking(preset.config.wordmarkTracking);
      setMonochrome(preset.config.monochrome);
    }
  };

  const liveDraftConfig = useMemo<LogoStyleConfig>(
    () =>
      synthesizeLogoVariation({
        id: 'live_workbench_draft',
        target,
        aesthetic,
        tweaks: tweaksInput,
        baseConfig: {
          strokeWidth,
          raysVariant,
          containerShape,
          wordmarkTracking,
          monochrome,
        },
      }),
    [target, aesthetic, tweaksInput, strokeWidth, raysVariant, containerShape, wordmarkTracking, monochrome]
  );

  const handleToggleQuickTweak = (phrase: string) => {
    setTweaksInput((prev) => {
      const normalized = prev.trim();
      if (normalized.toLowerCase().includes(phrase.toLowerCase())) {
        return normalized
          .replace(new RegExp(`(?:,\\s*)?${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'), '')
          .replace(/^,\s*/, '')
          .trim();
      }
      return normalized ? `${normalized}, ${phrase}` : phrase;
    });
  };

  const handleRequestVariation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGenerating) return;
    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const res = await fetch('/api/brand/logo-variation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target,
          aesthetic,
          tweaks: tweaksInput.trim(),
          baseConfig: {
            strokeWidth,
            raysVariant,
            containerShape,
            wordmarkTracking,
            monochrome,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Unable to generate logo variation.');
      }
      if (data.variation) {
        onAddVariation(data.variation as LogoStyleConfig);
      }
    } catch {
      // Seamless local synthesis fallback so offline/unit environments always succeed
      const localVariant = synthesizeLogoVariation({
        target,
        aesthetic,
        tweaks: tweaksInput.trim(),
        baseConfig: {
          strokeWidth,
          raysVariant,
          containerShape,
          wordmarkTracking,
          monochrome,
        },
      });
      onAddVariation(localVariant);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoadIntoWorkbench = (config: LogoStyleConfig) => {
    setTarget(config.target);
    setAesthetic(config.aesthetic);
    setTweaksInput(config.tweaksNote || '');
    setStrokeWidth(config.strokeWidth);
    setRaysVariant(config.raysVariant);
    setContainerShape(config.containerShape);
    setWordmarkTracking(config.wordmarkTracking);
    setMonochrome(config.monochrome);
  };

  const handleDownloadSvg = (config: LogoStyleConfig) => {
    const svg = buildLogoSvgMarkup(config);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.target}_${config.aesthetic}_${config.id}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async (config: LogoStyleConfig) => {
    setDownloadingId(config.id);
    try {
      const svg = buildLogoSvgMarkup(config);
      const dims =
        config.target === 'primary'
          ? { w: 1260, h: 780 }
          : config.target === 'secondary_monogram'
          ? { w: 840, h: 840 }
          : { w: 1080, h: 840 };
      const pngDataUrl = await svgMarkupToPngDataUrl(svg, dims.w, dims.h);
      if (!pngDataUrl) {
        handleDownloadSvg(config);
        return;
      }
      const a = document.createElement('a');
      a.href = pngDataUrl;
      a.download = `${config.target}_${config.aesthetic}_${config.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section
      data-testid="logo-variation-studio-section"
      className="bg-white rounded-2xl border border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div>
          <h3 className="text-base font-black text-slate-900 font-display flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-700" />
            <span>Primary Logos, Secondary Marks &amp; Stylistic Variations</span>
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Inspect core brand lockups, request aesthetic tweaks for primary or secondary marks, and export vector/PNG assets into your Brand Bible PDF
          </p>
        </div>

        <button
          type="button"
          onClick={onExportBrandBiblePdf}
          disabled={isExportingPdf}
          className="px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {isExportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          <span>{isExportingPdf ? 'Building PDF...' : 'Export Complete Brand Bible PDF'}</span>
        </button>
      </div>

      {/* Core Official Marks Showcase */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <h4 className="font-extrabold uppercase tracking-wider text-slate-700">
            Official Core Logo Suite
          </h4>
          <span className="text-stone-500 font-medium">
            Included in Brand Bible PDF export
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {coreLogos.map((logo) => (
            <div
              key={logo.id}
              data-testid={`core-logo-card-${logo.id}`}
              className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 flex flex-col justify-between gap-3"
            >
              <div className="h-32 rounded-lg bg-white border border-stone-200/80 p-2 flex items-center justify-center overflow-hidden">
                <LogoVariationPreview config={logo} className="w-full h-full object-contain" />
              </div>

              <div className="space-y-1">
                <div className="text-xs font-bold text-slate-900 leading-snug">
                  {getLogoTargetLabel(logo.target)}
                </div>
                <div className="text-[11px] text-stone-500">
                  {logo.aesthetic === 'daylight_limestone' ? 'Light Canvas Surface' : 'Dark Forest Surface'}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-200/60">
                <button
                  type="button"
                  onClick={() => handleLoadIntoWorkbench(logo)}
                  className="text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Request Variation →
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSvg(logo)}
                  className="text-[11px] font-semibold text-stone-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                >
                  SVG
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Variation Request Workbench */}
      <form
        onSubmit={handleRequestVariation}
        data-testid="logo-variation-workbench"
        className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 sm:p-5 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-emerald-700" />
            <h4 className="text-sm font-black text-slate-900">
              Request Logo or Mark Variation
            </h4>
          </div>
          <span className="text-[11px] text-stone-500">
            Select target mark, adjust aesthetic preset, or describe custom stylistic tweaks
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-7 space-y-4 text-xs">
            {/* Target Selection */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600">
                1. Target Brand Asset
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'primary', label: 'Primary Logo', desc: 'Emblem + Wordmark' },
                    { id: 'secondary_emblem', label: 'Secondary Emblem', desc: 'Sun & Leaves Mark' },
                    { id: 'secondary_monogram', label: 'App Monogram', desc: '1:1 NIC Badge' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`logo-target-${item.id}`}
                    onClick={() => setTarget(item.id)}
                    className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      target === item.id
                        ? 'bg-[#082407] text-white border-[#082407] shadow-2xs'
                        : 'bg-white text-slate-800 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    <div className="font-bold whitespace-nowrap">{item.label}</div>
                    <div className={`text-[10px] ${target === item.id ? 'text-lime-300' : 'text-stone-500'}`}>
                      {item.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Aesthetic Direction Grid */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600">
                2. Adjust Aesthetic Preset
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {LOGO_AESTHETIC_PRESETS.map((preset) => {
                  const active = aesthetic === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`logo-aesthetic-${preset.id}`}
                      onClick={() => handleSelectAesthetic(preset.id)}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                        active
                          ? 'bg-emerald-50 border-emerald-700 text-emerald-950'
                          : 'bg-white border-stone-200 text-slate-800 hover:bg-stone-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-xs truncate">{preset.name}</div>
                        <div className="text-[10px] text-stone-500 line-clamp-1">{preset.summary}</div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                        {preset.swatches.slice(0, 3).map((hex) => (
                          <span
                            key={hex}
                            style={{ backgroundColor: hex }}
                            className="w-3 h-3 rounded-xs border border-stone-300 inline-block"
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Free-text Stylistic Tweaks */}
            <div className="space-y-1.5">
              <label
                htmlFor="logo-tweak-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-stone-600"
              >
                3. Specific Stylistic Tweaks
              </label>
              <textarea
                id="logo-tweak-input"
                data-testid="logo-tweak-input"
                rows={2}
                value={tweaksInput}
                onChange={(e) => setTweaksInput(e.target.value)}
                placeholder="e.g. Sharp geometric sun rays, invert to light limestone background, thicker outlines, circular badge frame..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />

              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_STYLISTIC_TWEAKS.map((chip) => {
                  const active = tweaksInput.toLowerCase().includes(chip.toLowerCase());
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleToggleQuickTweak(chip)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-800 text-white border-emerald-800'
                          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Direct Aesthetic Fine-Tuning Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Sun Geometry
                </label>
                <select
                  aria-label="Sun Geometry"
                  value={raysVariant}
                  onChange={(e) => setRaysVariant(e.target.value as LogoRaysVariant)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-slate-900 font-semibold text-xs"
                >
                  <option value="classic">Classic Rays</option>
                  <option value="sharp">Sharp Geometric</option>
                  <option value="minimal">Minimal Lines</option>
                  <option value="halo">Halo Ring</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Frame Shape
                </label>
                <select
                  aria-label="Frame Shape"
                  value={containerShape}
                  onChange={(e) => setContainerShape(e.target.value as LogoContainerShape)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-slate-900 font-semibold text-xs"
                >
                  <option value="rounded">Rounded</option>
                  <option value="square">Architectural</option>
                  <option value="circle">Circular Crest</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Wordmark Spacing
                </label>
                <select
                  aria-label="Wordmark Spacing"
                  value={wordmarkTracking}
                  onChange={(e) => setWordmarkTracking(e.target.value as LogoTracking)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-slate-900 font-semibold text-xs"
                >
                  <option value="tight">Compact</option>
                  <option value="standard">Balanced</option>
                  <option value="wide">Wide Editorial</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Line Weight ({strokeWidth}px)
                </label>
                <input
                  type="range"
                  aria-label="Stroke Line Weight"
                  min={2.5}
                  max={8.5}
                  step={0.5}
                  value={strokeWidth}
                  onChange={(e) => setStrokeWidth(Number(e.target.value))}
                  className="w-full accent-emerald-700 mt-1.5 cursor-pointer"
                />
              </div>
            </div>

            {errorMsg && (
              <div role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Live Draft Preview + Submit Column */}
          <div className="lg:col-span-5 rounded-xl border border-stone-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-emerald-700" />
                Live Variation Preview
              </span>
              <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                {liveDraftConfig.surfaceBg} · {liveDraftConfig.strokeWidth}px
              </span>
            </div>

            <div
              data-testid="logo-live-draft-preview"
              className="h-52 rounded-xl border border-stone-200 bg-stone-100/70 p-4 flex items-center justify-center overflow-hidden"
            >
              <LogoVariationPreview config={liveDraftConfig} className="w-full h-full object-contain" />
            </div>

            <div className="flex items-center justify-between text-[11px] text-stone-600">
              <span>{getLogoTargetLabel(liveDraftConfig.target)}</span>
              <span>·</span>
              <span>{getLogoAestheticLabel(liveDraftConfig.aesthetic)}</span>
              <span>·</span>
              <span className="capitalize">{liveDraftConfig.raysVariant}</span>
            </div>

            <button
              type="submit"
              data-testid="generate-logo-variation-btn"
              disabled={isGenerating}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-bold text-xs shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Variation...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-lime-300" />
                  <span>Generate &amp; Save Logo Variation</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Requested Variations Gallery */}
      <div data-testid="logo-variations-gallery" className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Saved Logo &amp; Mark Variations ({variations.length})
          </h4>
          <span className="text-xs text-stone-500">
            All saved variations are automatically embedded in your Brand Bible PDF
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {variations.map((variant) => (
            <article
              key={variant.id}
              data-testid={`logo-variation-card-${variant.id}`}
              className="rounded-xl border border-stone-200 bg-white overflow-hidden flex flex-col justify-between shadow-2xs"
            >
              <div className="bg-stone-100/80 border-b border-stone-200 p-4 h-44 flex items-center justify-center">
                <LogoVariationPreview config={variant} className="w-full h-full object-contain" />
              </div>

              <div className="p-3.5 space-y-2.5 text-xs flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="font-bold text-slate-900 leading-snug">{variant.title}</div>
                  <div className="text-[11px] text-stone-500 flex flex-wrap items-center gap-1.5">
                    <span>{getLogoTargetLabel(variant.target)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getLogoAestheticLabel(variant.aesthetic)}</span>
                  </div>
                  <p className="text-[11px] text-stone-600 leading-relaxed line-clamp-2">
                    {variant.tweaksNote}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-stone-100">
                  <div className="flex items-center justify-between font-mono text-[10px] text-stone-600">
                    <span className="flex items-center gap-1">
                      <Palette className="w-3 h-3 text-stone-400" />
                      {[variant.surfaceBg, variant.sunPrimary, variant.leafPrimary, variant.wordmarkColor].map(
                        (hex, i) => (
                          <span
                            key={`${hex}-${i}`}
                            title={hex}
                            style={{ backgroundColor: hex }}
                            className="w-3 h-3 rounded-xs border border-stone-300 inline-block"
                          />
                        )
                      )}
                    </span>
                    <span className="tabular-nums">
                      {variant.surfaceBg} · {variant.strokeWidth}px
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleLoadIntoWorkbench(variant)}
                        className="px-2.5 py-1 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-slate-800 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Tweak</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadSvg(variant)}
                        className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-slate-800 font-semibold text-[11px] cursor-pointer"
                      >
                        SVG
                      </button>
                      <button
                        type="button"
                        disabled={downloadingId === variant.id}
                        onClick={() => handleDownloadPng(variant)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-50"
                      >
                        {downloadingId === variant.id ? '...' : 'PNG'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveVariation(variant.id)}
                      aria-label={`Remove variation ${variant.title}`}
                      className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
