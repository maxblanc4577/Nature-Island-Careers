export type LogoTargetType = 'primary' | 'secondary_emblem' | 'secondary_monogram';

export type LogoAestheticId =
  | 'official_forest'
  | 'minimal_mono'
  | 'geometric_cleantech'
  | 'civic_gold'
  | 'daylight_limestone'
  | 'sunset_ecoresort';

export type LogoRaysVariant = 'classic' | 'sharp' | 'minimal' | 'halo';
export type LogoContainerShape = 'rounded' | 'square' | 'circle';
export type LogoTracking = 'tight' | 'standard' | 'wide';

export interface LogoStyleConfig {
  id: string;
  title: string;
  target: LogoTargetType;
  aesthetic: LogoAestheticId;
  tweaksNote: string;
  rationale: string;
  surfaceBg: string;
  surfaceBorder: string;
  wordmarkColor: string;
  subtitleColor: string;
  sunPrimary: string;
  sunSecondary: string;
  leafPrimary: string;
  leafSecondary: string;
  leafOutline: string;
  strokeWidth: number;
  raysVariant: LogoRaysVariant;
  containerShape: LogoContainerShape;
  monochrome: boolean;
  wordmarkTracking: LogoTracking;
  createdAt: string;
  source?: 'gemini' | 'preset';
}

export interface LogoAestheticPresetMeta {
  id: LogoAestheticId;
  name: string;
  summary: string;
  swatches: string[];
  config: Omit<
    LogoStyleConfig,
    'id' | 'title' | 'target' | 'aesthetic' | 'tweaksNote' | 'rationale' | 'createdAt'
  >;
}

export const LOGO_AESTHETIC_PRESETS: LogoAestheticPresetMeta[] = [
  {
    id: 'official_forest',
    name: 'Official Forest Crest',
    summary: 'Deep Waitukubuli forest green with luminous lime botanicals and rising gold sun',
    swatches: ['#082407', '#5BC22B', '#FACC15', '#FFFFFF'],
    config: {
      surfaceBg: '#082407',
      surfaceBorder: '#5BC22B',
      wordmarkColor: '#FFFFFF',
      subtitleColor: '#5BC22B',
      sunPrimary: '#FACC15',
      sunSecondary: '#F59E0B',
      leafPrimary: '#65A30D',
      leafSecondary: '#15803D',
      leafOutline: '#D9F99D',
      strokeWidth: 5.5,
      raysVariant: 'classic',
      containerShape: 'rounded',
      monochrome: false,
      wordmarkTracking: 'standard',
    },
  },
  {
    id: 'minimal_mono',
    name: 'Minimalist Monochrome',
    summary: 'High-contrast single-ink volcanic slate stamp built for embossing and clean dark print',
    swatches: ['#FFFFFF', '#0F172A', '#334155', '#CBD5E1'],
    config: {
      surfaceBg: '#FFFFFF',
      surfaceBorder: '#0F172A',
      wordmarkColor: '#0F172A',
      subtitleColor: '#334155',
      sunPrimary: '#0F172A',
      sunSecondary: '#334155',
      leafPrimary: '#1E293B',
      leafSecondary: '#0F172A',
      leafOutline: '#FFFFFF',
      strokeWidth: 5,
      raysVariant: 'minimal',
      containerShape: 'square',
      monochrome: true,
      wordmarkTracking: 'wide',
    },
  },
  {
    id: 'geometric_cleantech',
    name: 'Geometric Clean-Tech',
    summary: 'Sharp angular sun rays, high-precision linework, and deep emerald contrast',
    swatches: ['#052E16', '#34D399', '#FBBF24', '#ECFEFF'],
    config: {
      surfaceBg: '#052E16',
      surfaceBorder: '#34D399',
      wordmarkColor: '#ECFEFF',
      subtitleColor: '#34D399',
      sunPrimary: '#FDE047',
      sunSecondary: '#F59E0B',
      leafPrimary: '#10B981',
      leafSecondary: '#047857',
      leafOutline: '#A7F3D0',
      strokeWidth: 4,
      raysVariant: 'sharp',
      containerShape: 'rounded',
      monochrome: false,
      wordmarkTracking: 'wide',
    },
  },
  {
    id: 'civic_gold',
    name: 'Civic Gold Heritage',
    summary: 'Ministerial charcoal & obsidian ground accented with ceremonial champagne gold',
    swatches: ['#09090B', '#D97706', '#FDE68A', '#F8FAFC'],
    config: {
      surfaceBg: '#09090B',
      surfaceBorder: '#D97706',
      wordmarkColor: '#F8FAFC',
      subtitleColor: '#FBBF24',
      sunPrimary: '#FDE68A',
      sunSecondary: '#D97706',
      leafPrimary: '#B45309',
      leafSecondary: '#78350F',
      leafOutline: '#FEF3C7',
      strokeWidth: 5,
      raysVariant: 'halo',
      containerShape: 'rounded',
      monochrome: false,
      wordmarkTracking: 'wide',
    },
  },
  {
    id: 'daylight_limestone',
    name: 'Daylight Limestone',
    summary: 'Crisp off-white neutral surface anchored by deep forest typography and warm amber sun',
    swatches: ['#F8FAF8', '#082407', '#15803D', '#EA580C'],
    config: {
      surfaceBg: '#F8FAF8',
      surfaceBorder: '#15803D',
      wordmarkColor: '#082407',
      subtitleColor: '#15803D',
      sunPrimary: '#F59E0B',
      sunSecondary: '#EA580C',
      leafPrimary: '#16A34A',
      leafSecondary: '#166534',
      leafOutline: '#082407',
      strokeWidth: 5,
      raysVariant: 'classic',
      containerShape: 'rounded',
      monochrome: false,
      wordmarkTracking: 'standard',
    },
  },
  {
    id: 'sunset_ecoresort',
    name: 'Sunset Eco-Resort',
    summary: 'Editorial warm dusk palette blending deep canopy teal with tropical marigold glow',
    swatches: ['#042F2E', '#F97316', '#FACC15', '#F0FDFA'],
    config: {
      surfaceBg: '#042F2E',
      surfaceBorder: '#FB923C',
      wordmarkColor: '#F0FDFA',
      subtitleColor: '#FDBA74',
      sunPrimary: '#FACC15',
      sunSecondary: '#F97316',
      leafPrimary: '#14B8A6',
      leafSecondary: '#0F766E',
      leafOutline: '#99F6E4',
      strokeWidth: 6,
      raysVariant: 'halo',
      containerShape: 'circle',
      monochrome: false,
      wordmarkTracking: 'standard',
    },
  },
];

export const QUICK_STYLISTIC_TWEAKS: string[] = [
  'Sharp geometric sun rays',
  'Monochrome charcoal ink',
  'Invert to light background',
  'Thicker crisp outlines',
  'Circular badge container',
  'Wide executive letter spacing',
  'Minimalist flat halo',
  'Warm gold accent highlight',
];

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function normalizeSafeHex(candidate: unknown, fallback: string): string {
  if (typeof candidate === 'string' && HEX_COLOR_RE.test(candidate.trim())) {
    return candidate.trim().toUpperCase();
  }
  return fallback;
}

export function getLogoTargetLabel(target: LogoTargetType): string {
  switch (target) {
    case 'primary':
      return 'Primary Logo Lockup';
    case 'secondary_emblem':
      return 'Secondary Emblem Mark';
    case 'secondary_monogram':
      return 'App Monogram Badge';
  }
}

export function getLogoAestheticLabel(aesthetic: LogoAestheticId): string {
  return (
    LOGO_AESTHETIC_PRESETS.find((p) => p.id === aesthetic)?.name || 'Official Forest Crest'
  );
}

/**
 * Deterministically synthesizes a LogoStyleConfig from an aesthetic preset,
 * target asset type, and free-text stylistic tweaks. Also used to sanitize
 * and validate AI-suggested style parameters.
 */
export function synthesizeLogoVariation(params: {
  id?: string;
  target: LogoTargetType;
  aesthetic: LogoAestheticId;
  tweaks?: string;
  baseConfig?: Partial<LogoStyleConfig>;
  aiOverrides?: Partial<LogoStyleConfig>;
}): LogoStyleConfig {
  const preset =
    LOGO_AESTHETIC_PRESETS.find((p) => p.id === params.aesthetic) ||
    LOGO_AESTHETIC_PRESETS[0];

  const base = {
    ...preset.config,
    ...(params.baseConfig || {}),
  };

  const tweakText = (params.tweaks || '').trim();
  const lower = tweakText.toLowerCase();

  let surfaceBg = base.surfaceBg;
  let surfaceBorder = base.surfaceBorder;
  let wordmarkColor = base.wordmarkColor;
  let subtitleColor = base.subtitleColor;
  let sunPrimary = base.sunPrimary;
  let sunSecondary = base.sunSecondary;
  let leafPrimary = base.leafPrimary;
  let leafSecondary = base.leafSecondary;
  let leafOutline = base.leafOutline;
  let strokeWidth = base.strokeWidth;
  let raysVariant: LogoRaysVariant = base.raysVariant;
  let containerShape: LogoContainerShape = base.containerShape;
  let monochrome = base.monochrome;
  let wordmarkTracking: LogoTracking = base.wordmarkTracking;

  // Interpret explicit stylistic tweak keywords
  if (/\b(light|white|cream|paper|limestone|invert)\b/.test(lower)) {
    if (monochrome || /\b(monochrome|black|slate|ink|charcoal)\b/.test(lower)) {
      surfaceBg = '#FFFFFF';
      surfaceBorder = '#0F172A';
      wordmarkColor = '#0F172A';
      subtitleColor = '#334155';
      leafOutline = '#0F172A';
    } else {
      surfaceBg = '#F8FAF8';
      surfaceBorder = '#15803D';
      wordmarkColor = '#082407';
      subtitleColor = '#15803D';
      leafOutline = '#082407';
    }
  } else if (/\b(dark|obsidian|midnight|blackground|night)\b/.test(lower)) {
    surfaceBg = '#082407';
    surfaceBorder = '#5BC22B';
    wordmarkColor = '#FFFFFF';
    subtitleColor = '#5BC22B';
    leafOutline = '#D9F99D';
  }

  if (/\b(monochrome|mono|single-color|single color|grayscale|charcoal|stencil)\b/.test(lower)) {
    monochrome = true;
    const isLightBg = surfaceBg === '#FFFFFF' || surfaceBg === '#F8FAF8';
    if (isLightBg) {
      sunPrimary = '#0F172A';
      sunSecondary = '#334155';
      leafPrimary = '#1E293B';
      leafSecondary = '#0F172A';
      leafOutline = '#FFFFFF';
      wordmarkColor = '#0F172A';
      subtitleColor = '#334155';
      surfaceBorder = '#0F172A';
    } else {
      surfaceBg = '#0F172A';
      surfaceBorder = '#F8FAFC';
      sunPrimary = '#F8FAFC';
      sunSecondary = '#CBD5E1';
      leafPrimary = '#E2E8F0';
      leafSecondary = '#94A3B8';
      leafOutline = '#0F172A';
      wordmarkColor = '#FFFFFF';
      subtitleColor = '#CBD5E1';
    }
  }

  if (/\b(gold|amber|champagne|bronze|luxury|foil)\b/.test(lower) && !monochrome) {
    sunPrimary = '#FDE68A';
    sunSecondary = '#D97706';
    subtitleColor = '#FBBF24';
    surfaceBorder = '#D97706';
  }

  if (/\b(teal|ocean|blue|caribbean sea|aqua|cyan)\b/.test(lower) && !monochrome) {
    leafPrimary = '#0D9488';
    leafSecondary = '#0F766E';
    leafOutline = '#99F6E4';
    if (surfaceBg === '#082407') {
      surfaceBg = '#042F2E';
    }
  }

  if (/\b(sharp|angular|geometric|faceted|spike)\b/.test(lower)) {
    raysVariant = 'sharp';
  } else if (/\b(halo|soft|ring|minimal|subtle|flat|clean)\b/.test(lower)) {
    raysVariant = /\b(halo|ring|sunbeam)\b/.test(lower) ? 'halo' : 'minimal';
  }

  if (/\b(thick|bold|heavy|Chunky)\b/i.test(lower)) {
    strokeWidth = 7.5;
  } else if (/\b(thin|fine|delicate|hairline|lightweight)\b/.test(lower)) {
    strokeWidth = 3;
  }

  if (/\b(circle|circular|badge|seal|round badge)\b/.test(lower)) {
    containerShape = 'circle';
  } else if (/\b(square|sharp corners|box|editorial frame)\b/.test(lower)) {
    containerShape = 'square';
  } else if (/\b(rounded|pill|soft corners)\b/.test(lower)) {
    containerShape = 'rounded';
  }

  if (/\b(wide|spaced|editorial|tracking)\b/.test(lower)) {
    wordmarkTracking = 'wide';
  } else if (/\b(tight|compact|condensed)\b/.test(lower)) {
    wordmarkTracking = 'tight';
  }

  // Merge AI overrides safely if supplied
  const ai = params.aiOverrides || {};
  const validRays: LogoRaysVariant[] = ['classic', 'sharp', 'minimal', 'halo'];
  const validShapes: LogoContainerShape[] = ['rounded', 'square', 'circle'];
  const validTracking: LogoTracking[] = ['tight', 'standard', 'wide'];

  const finalConfig: LogoStyleConfig = {
    id:
      params.id ||
      `var_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title:
      typeof ai.title === 'string' && ai.title.trim()
        ? ai.title.trim().slice(0, 80)
        : `${preset.name} · ${getLogoTargetLabel(params.target)}`,
    target: params.target,
    aesthetic: params.aesthetic,
    tweaksNote: tweakText || `Styled with ${preset.name} aesthetic preset`,
    rationale:
      typeof ai.rationale === 'string' && ai.rationale.trim()
        ? ai.rationale.trim().slice(0, 240)
        : `Adapted ${getLogoTargetLabel(params.target).toLowerCase()} geometry using ${preset.name.toLowerCase()} balance${tweakText ? ` and custom styling ("${tweakText.slice(0, 80)}")` : ''}.`,
    surfaceBg: normalizeSafeHex(ai.surfaceBg, surfaceBg),
    surfaceBorder: normalizeSafeHex(ai.surfaceBorder, surfaceBorder),
    wordmarkColor: normalizeSafeHex(ai.wordmarkColor, wordmarkColor),
    subtitleColor: normalizeSafeHex(ai.subtitleColor, subtitleColor),
    sunPrimary: normalizeSafeHex(ai.sunPrimary, sunPrimary),
    sunSecondary: normalizeSafeHex(ai.sunSecondary, sunSecondary),
    leafPrimary: normalizeSafeHex(ai.leafPrimary, leafPrimary),
    leafSecondary: normalizeSafeHex(ai.leafSecondary, leafSecondary),
    leafOutline: normalizeSafeHex(ai.leafOutline, leafOutline),
    strokeWidth:
      typeof ai.strokeWidth === 'number' && ai.strokeWidth >= 2 && ai.strokeWidth <= 9
        ? Number(ai.strokeWidth.toFixed(1))
        : strokeWidth,
    raysVariant: validRays.includes(ai.raysVariant as LogoRaysVariant)
      ? (ai.raysVariant as LogoRaysVariant)
      : raysVariant,
    containerShape: validShapes.includes(ai.containerShape as LogoContainerShape)
      ? (ai.containerShape as LogoContainerShape)
      : containerShape,
    monochrome: typeof ai.monochrome === 'boolean' ? ai.monochrome : monochrome,
    wordmarkTracking: validTracking.includes(ai.wordmarkTracking as LogoTracking)
      ? (ai.wordmarkTracking as LogoTracking)
      : wordmarkTracking,
    createdAt: new Date().toISOString(),
    source: ai.source || 'preset',
  };

  return finalConfig;
}

export const STARTER_LOGO_VARIATIONS: LogoStyleConfig[] = [
  synthesizeLogoVariation({
    id: 'starter_var_monochrome_stamp',
    target: 'secondary_emblem',
    aesthetic: 'minimal_mono',
    tweaks: 'Monochrome charcoal ink on light surface with minimalist sun halo',
  }),
  synthesizeLogoVariation({
    id: 'starter_var_civic_gold_lockup',
    target: 'primary',
    aesthetic: 'civic_gold',
    tweaks: 'Gold foil solar highlights with wide executive tracking',
  }),
];

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderEmblemSvgInner(config: LogoStyleConfig): string {
  const sw = config.strokeWidth;

  const raysMarkup = (() => {
    if (config.raysVariant === 'minimal') {
      return `
        <path d="M 355 245 A 55 55 0 0 1 445 245" fill="none" stroke="${config.sunPrimary}" stroke-width="${Math.max(3, sw * 0.85)}" stroke-linecap="round" />
        <line x1="400" y1="140" x2="400" y2="178" stroke="${config.sunPrimary}" stroke-width="${Math.max(3, sw * 0.9)}" stroke-linecap="round" />
        <line x1="330" y1="168" x2="356" y2="196" stroke="${config.sunPrimary}" stroke-width="${Math.max(3, sw * 0.85)}" stroke-linecap="round" />
        <line x1="470" y1="168" x2="444" y2="196" stroke="${config.sunPrimary}" stroke-width="${Math.max(3, sw * 0.85)}" stroke-linecap="round" />
      `;
    }
    if (config.raysVariant === 'halo') {
      return `
        <circle cx="400" cy="242" r="82" fill="none" stroke="${config.sunPrimary}" stroke-width="${Math.max(2.5, sw * 0.65)}" stroke-dasharray="14 10" />
        <circle cx="400" cy="242" r="64" fill="none" stroke="${config.sunSecondary}" stroke-width="${Math.max(2, sw * 0.5)}" opacity="0.85" />
      `;
    }
    if (config.raysVariant === 'sharp') {
      return `
        <path d="M 320 258 L 246 200 L 342 228 L 284 148 L 360 208 L 336 122 L 384 198 L 400 108 L 416 198 L 464 122 L 440 208 L 516 148 L 458 228 L 554 200 L 480 258 Z"
          fill="${config.sunPrimary}" stroke="${config.sunSecondary}" stroke-width="${Math.max(2.5, sw * 0.6)}" stroke-linejoin="miter" />
      `;
    }
    return `
      <path d="M 326 258 L 264 212 L 346 232 L 296 164 L 363 213 L 343 136 L 385 204 L 400 120 L 415 204 L 457 136 L 437 213 L 504 164 L 454 232 L 536 212 L 474 258 Z"
        fill="${config.sunPrimary}" stroke="${config.sunSecondary}" stroke-width="${Math.max(2.5, sw * 0.6)}" stroke-linejoin="round" />
    `;
  })();

  return `
    ${raysMarkup}
    <ellipse cx="400" cy="262" rx="58" ry="44" fill="${config.sunPrimary}" />
    <path d="M 350 245 Q 400 225 450 245 Q 422 276 400 330 Q 378 276 350 245 Z" fill="${config.sunSecondary}" />
    <path d="M 394 338 C 386 286, 355 252, 300 248 C 258 245, 232 238, 216 218 C 220 264, 236 306, 278 314 C 324 322, 362 320, 388 345 Z"
      fill="${config.leafPrimary}" stroke="${config.leafOutline}" stroke-width="${sw}" stroke-linejoin="round" />
    <path d="M 390 340 C 374 300, 336 278, 268 276" fill="none" stroke="${config.leafOutline}" stroke-width="${sw}" stroke-linecap="round" />
    <path d="M 406 338 C 414 286, 445 252, 500 248 C 542 245, 568 238, 584 218 C 580 264, 564 306, 522 314 C 476 322, 438 320, 412 345 Z"
      fill="${config.leafPrimary}" stroke="${config.leafOutline}" stroke-width="${sw}" stroke-linejoin="round" />
    <path d="M 410 340 C 426 300, 464 278, 532 276" fill="none" stroke="${config.leafOutline}" stroke-width="${sw}" stroke-linecap="round" />
    <path d="M 392 346 C 365 326, 326 328, 298 344 C 320 364, 356 352, 392 354 Z"
      fill="${config.leafSecondary}" stroke="${config.leafOutline}" stroke-width="${Math.max(2.5, sw * 0.85)}" stroke-linejoin="round" />
    <path d="M 408 346 C 435 326, 474 328, 502 344 C 480 364, 444 352, 408 354 Z"
      fill="${config.leafSecondary}" stroke="${config.leafOutline}" stroke-width="${Math.max(2.5, sw * 0.85)}" stroke-linejoin="round" />
    <path d="M 392 332 L 391 364 Q 400 370 409 364 L 408 332 Z" fill="${config.leafOutline}" />
  `;
}

/**
 * Generates clean, self-contained XML SVG markup for a LogoStyleConfig variation.
 */
export function buildLogoSvgMarkup(
  config: LogoStyleConfig,
  brandName = 'NATURE ISLAND',
  subBrand = 'CAREERS'
): string {
  const radius =
    config.containerShape === 'circle'
      ? 999
      : config.containerShape === 'square'
      ? 4
      : 28;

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
    const isCircle = config.containerShape === 'circle';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 280" width="360" height="280" role="img" aria-label="${escapeXml(config.title)}">
  ${
    isCircle
      ? `<circle cx="180" cy="140" r="126" fill="${config.surfaceBg}" stroke="${config.surfaceBorder}" stroke-width="4" />`
      : `<rect x="10" y="10" width="340" height="260" rx="${config.containerShape === 'square' ? 4 : 28}" fill="${config.surfaceBg}" stroke="${config.surfaceBorder}" stroke-width="4" />`
  }
  <g transform="translate(-84, -18) scale(0.66)">
    ${renderEmblemSvgInner(config)}
  </g>
</svg>`;
  }

  if (config.target === 'secondary_monogram') {
    const isCircle = config.containerShape === 'circle';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 280" width="280" height="280" role="img" aria-label="${escapeXml(config.title)}">
  ${
    isCircle
      ? `<circle cx="140" cy="140" r="126" fill="${config.surfaceBg}" stroke="${config.surfaceBorder}" stroke-width="5" />`
      : `<rect x="10" y="10" width="260" height="260" rx="${config.containerShape === 'square' ? 8 : 42}" fill="${config.surfaceBg}" stroke="${config.surfaceBorder}" stroke-width="5" />`
  }
  <g transform="translate(-40, -14) scale(0.45)">
    ${renderEmblemSvgInner(config)}
  </g>
  <text x="140" y="210" text-anchor="middle" fill="${config.wordmarkColor}" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="900" font-size="60" letter-spacing="4px">NIC</text>
  <text x="140" y="236" text-anchor="middle" fill="${config.subtitleColor}" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="12" letter-spacing="4px">DOMINICA</text>
</svg>`;
  }

  // Primary Logo Lockup
  const safeBrand = escapeXml(brandName);
  const safeSub = escapeXml(subBrand);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 260" width="420" height="260" role="img" aria-label="${escapeXml(config.title)}">
  <rect x="8" y="8" width="404" height="244" rx="${Math.min(radius, 36)}" fill="${config.surfaceBg}" stroke="${config.surfaceBorder}" stroke-width="4" />
  <g transform="translate(18, -32) scale(0.48)">
    ${renderEmblemSvgInner(config)}
  </g>
  <text x="210" y="188" text-anchor="middle" fill="${config.wordmarkColor}" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="900" font-size="28" letter-spacing="${letterSpacingTitle}">${safeBrand}</text>
  <text x="210" y="216" text-anchor="middle" fill="${config.subtitleColor}" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="13" letter-spacing="${letterSpacingSub}">${safeSub}</text>
</svg>`;
}

/**
 * Converts standalone SVG markup into a high-resolution PNG data URL in the browser.
 * Safely returns null in non-browser/headless environments without 2D canvas support.
 */
export async function svgMarkupToPngDataUrl(
  svgMarkup: string,
  width: number,
  height: number
): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      const img = new Image();
      const svgBase64 =
        typeof btoa === 'function'
          ? btoa(unescape(encodeURIComponent(svgMarkup)))
          : '';
      const dataUri = svgBase64
        ? `data:image/svg+xml;base64,${svgBase64}`
        : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

      const timer = window.setTimeout(() => resolve(null), 1800);

      img.onload = () => {
        window.clearTimeout(timer);
        try {
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };

      img.onerror = () => {
        window.clearTimeout(timer);
        resolve(null);
      };

      img.src = dataUri;
    } catch {
      resolve(null);
    }
  });
}

export function getOfficialCoreBrandConfigs(): LogoStyleConfig[] {
  return [
    synthesizeLogoVariation({
      id: 'official_primary_lockup',
      target: 'primary',
      aesthetic: 'official_forest',
      tweaks: 'Primary Stacked Lockup on Dominican Forest Green (#082407)',
    }),
    synthesizeLogoVariation({
      id: 'official_primary_light_clearspace',
      target: 'primary',
      aesthetic: 'daylight_limestone',
      tweaks: 'Primary Lockup for Light Daylight Limestone (#F8FAF8) Surfaces',
    }),
    synthesizeLogoVariation({
      id: 'official_secondary_emblem',
      target: 'secondary_emblem',
      aesthetic: 'official_forest',
      tweaks: 'Official Rising Sun & Botanical Leaf Emblem Mark',
    }),
    synthesizeLogoVariation({
      id: 'official_secondary_monogram',
      target: 'secondary_monogram',
      aesthetic: 'official_forest',
      tweaks: 'Compact 1:1 Social Avatar & Favicon Monogram Badge',
    }),
  ];
}
