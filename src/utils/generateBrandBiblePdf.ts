import * as jspdfModule from 'jspdf';
import {
  getContrastRatio,
  getWcagRating,
  hexToHsl,
  hexToRgb,
  isColorLight,
} from './colorUtils';
import {
  buildLogoSvgMarkup,
  getLogoAestheticLabel,
  getLogoTargetLabel,
  LogoStyleConfig,
  svgMarkupToPngDataUrl,
} from './logoVariations';

export interface PdfColorSwatch {
  name: string;
  role: string;
  hex: string;
  description: string;
}

export interface PdfFontPairing {
  id: string;
  name: string;
  displayFont: string;
  bodyFont: string;
  description: string;
  vibe: string;
}

export interface PdfBrandVoice {
  descriptors: string[];
  toneGuide: {
    overview: string;
    doList: string[];
    dontList: string[];
    customerExample: string;
  };
  taglines: string[];
}

export interface PdfSocialSpec {
  platform: string;
  title: string;
  dimensions: string;
  aspectRatio: string;
  recommendedFormat: string;
  safeZoneNotes: string;
}

export interface BrandBibleExportOptions {
  brandName?: string;
  brandSlogan: string;
  brandSubtitle: string;
  missionStatement: string;
  palette: PdfColorSwatch[];
  selectedFontPairing: PdfFontPairing;
  allFontPairings: PdfFontPairing[];
  brandVoice: PdfBrandVoice;
  coreLogos: LogoStyleConfig[];
  customVariations: LogoStyleConfig[];
  socialSpecs: PdfSocialSpec[];
}

function toPdfSafeText(input: string): string {
  if (!input) return '';
  return input
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[•·]/g, '-')
    .replace(/[—–]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/×/g, 'x')
    .replace(/≈/g, '~')
    .replace(/\s+/g, ' ')
    .trim();
}

function hexTuple(hex: string, fallback: [number, number, number] = [15, 23, 42]): [number, number, number] {
  const rgb = hexToRgb(hex);
  if (!rgb) return fallback;
  return [rgb.r, rgb.g, rgb.b];
}

function drawVectorFallbackLogo(
  pdf: any,
  logo: LogoStyleConfig,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const bg = hexTuple(logo.surfaceBg, [8, 36, 7]);
  const border = hexTuple(logo.surfaceBorder, [91, 194, 43]);
  const sun = hexTuple(logo.sunPrimary, [250, 204, 21]);
  const leaf = hexTuple(logo.leafPrimary, [101, 163, 13]);
  const word = hexTuple(logo.wordmarkColor, [255, 255, 255]);
  const sub = hexTuple(logo.subtitleColor, [91, 194, 43]);

  pdf?.setFillColor?.(bg[0], bg[1], bg[2]);
  pdf?.setDrawColor?.(border[0], border[1], border[2]);
  pdf?.setLineWidth?.(0.5);
  pdf?.roundedRect?.(x, y, w, h, 2, 2, 'FD');

  const cx = x + w / 2;
  const cy = y + h * 0.4;
  pdf?.setFillColor?.(sun[0], sun[1], sun[2]);
  pdf?.circle?.(cx, cy, Math.min(w, h) * 0.14, 'F');

  pdf?.setFillColor?.(leaf[0], leaf[1], leaf[2]);
  pdf?.ellipse?.(cx - w * 0.1, cy + h * 0.08, w * 0.11, h * 0.06, 'F');
  pdf?.ellipse?.(cx + w * 0.1, cy + h * 0.08, w * 0.11, h * 0.06, 'F');

  if (logo.target === 'primary') {
    pdf?.setTextColor?.(word[0], word[1], word[2]);
    pdf?.setFont?.('helvetica', 'bold');
    pdf?.setFontSize?.(8);
    pdf?.text?.('NATURE ISLAND', cx, y + h * 0.72, { align: 'center' });
    pdf?.setTextColor?.(sub[0], sub[1], sub[2]);
    pdf?.setFontSize?.(6);
    pdf?.text?.('CAREERS', cx, y + h * 0.85, { align: 'center' });
  } else if (logo.target === 'secondary_monogram') {
    pdf?.setTextColor?.(word[0], word[1], word[2]);
    pdf?.setFont?.('helvetica', 'bold');
    pdf?.setFontSize?.(10);
    pdf?.text?.('NIC', cx, y + h * 0.8, { align: 'center' });
  }
}

export function buildBrandBiblePdfFilename(brandName = 'Nature_Island_Careers'): string {
  const safeBrand = brandName
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^\w.-]/gi, '_');
  const dateTag = new Date().toISOString().slice(0, 10);
  return `${safeBrand}_Brand_Bible_${dateTag}.pdf`;
}

export async function buildBrandBiblePdfDocument(
  options: BrandBibleExportOptions
): Promise<{ fileName: string; pdf: any; totalPages: number }> {
  const brandName = toPdfSafeText(options.brandName || 'Nature Island Careers');
  const fileName = buildBrandBiblePdfFilename(brandName);

  const JsPDFConstructor =
    (jspdfModule as any).jsPDF ||
    (jspdfModule as any).default?.jsPDF ||
    (jspdfModule as any).default;

  let pdf: any;
  try {
    pdf = new JsPDFConstructor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  } catch {
    pdf = JsPDFConstructor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  }

  const pageWidth = pdf?.internal?.pageSize?.getWidth?.() ?? 210;
  const pageHeight = pdf?.internal?.pageSize?.getHeight?.() ?? 297;
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  const generatedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Pre-rasterize all core logos and custom variations to PNG where canvas is available
  const allLogoAssets = [...options.coreLogos, ...options.customVariations.slice(0, 6)];
  const pngByLogoId = new Map<string, string | null>();
  await Promise.all(
    allLogoAssets.map(async (logo) => {
      const dims =
        logo.target === 'primary'
          ? { w: 420, h: 260 }
          : logo.target === 'secondary_monogram'
          ? { w: 280, h: 280 }
          : { w: 360, h: 280 };
      const markup = buildLogoSvgMarkup(logo);
      const png = await svgMarkupToPngDataUrl(markup, dims.w, dims.h);
      pngByLogoId.set(logo.id, png);
    })
  );

  const drawLogoAsset = (
    logo: LogoStyleConfig,
    x: number,
    y: number,
    w: number,
    h: number
  ) => {
    const png = pngByLogoId.get(logo.id);
    if (png && typeof pdf?.addImage === 'function') {
      try {
        pdf.addImage(png, 'PNG', x, y, w, h);
        return;
      } catch {
        // Fallback to geometric vector logo drawing
      }
    }
    drawVectorFallbackLogo(pdf, logo, x, y, w, h);
  };

  const drawRunningChrome = (sectionTitle: string, pageNum: number, totalPages: number) => {
    pdf?.setFillColor?.(8, 36, 7);
    pdf?.rect?.(0, 0, pageWidth, 16, 'F');
    pdf?.setFillColor?.(91, 194, 43);
    pdf?.rect?.(0, 16, pageWidth, 1.2, 'F');

    pdf?.setTextColor?.(255, 255, 255);
    pdf?.setFont?.('helvetica', 'bold');
    pdf?.setFontSize?.(9);
    pdf?.text?.(`${brandName.toUpperCase()} - OFFICIAL BRAND BIBLE`, margin, 10);

    pdf?.setFont?.('helvetica', 'normal');
    pdf?.setFontSize?.(8);
    pdf?.setTextColor?.(217, 249, 157);
    pdf?.text?.(toPdfSafeText(sectionTitle), pageWidth - margin, 10, { align: 'right' });

    // Footer
    pdf?.setDrawColor?.(226, 232, 240);
    pdf?.setLineWidth?.(0.3);
    pdf?.line?.(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);
    pdf?.setTextColor?.(100, 116, 139);
    pdf?.setFontSize?.(7.5);
    pdf?.text?.(
      `${brandName} Brand System - Issued ${generatedDate}`,
      margin,
      pageHeight - 6
    );
    pdf?.text?.(`Page ${pageNum} of ${totalPages}`, pageWidth - margin, pageHeight - 6, {
      align: 'right',
    });
  };

  const totalPages = 5;

  // =====================================================
  // PAGE 1: COVER & BRAND IDENTITY FOUNDATION
  // =====================================================
  pdf?.setFillColor?.(8, 36, 7); // Dominican Forest Green
  pdf?.rect?.(0, 0, pageWidth, 118, 'F');
  pdf?.setFillColor?.(91, 194, 43); // Nature Lime accent rule
  pdf?.rect?.(0, 118, pageWidth, 2.5, 'F');

  // Primary logo showcase centered in hero banner
  const primaryHeroLogo = options.coreLogos[0];
  if (primaryHeroLogo) {
    drawLogoAsset(primaryHeroLogo, margin, 16, 68, 42);
  }
  const emblemHeroLogo = options.coreLogos[2];
  if (emblemHeroLogo) {
    drawLogoAsset(emblemHeroLogo, pageWidth - margin - 46, 18, 46, 36);
  }

  pdf?.setTextColor?.(91, 194, 43);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(9);
  pdf?.text?.('OFFICIAL VISUAL IDENTITY & MESSAGING SYSTEM', margin, 74);

  pdf?.setTextColor?.(255, 255, 255);
  pdf?.setFontSize?.(24);
  pdf?.text?.(`${brandName} Brand Bible`, margin, 86);

  pdf?.setTextColor?.(226, 232, 240);
  pdf?.setFont?.('helvetica', 'normal');
  pdf?.setFontSize?.(11);
  const heroSloganLines = pdf?.splitTextToSize?.(toPdfSafeText(options.brandSlogan), contentWidth) ?? [
    toPdfSafeText(options.brandSlogan),
  ];
  pdf?.text?.(heroSloganLines.slice(0, 2), margin, 97);

  pdf?.setFontSize?.(8.5);
  pdf?.setTextColor?.(163, 230, 53);
  pdf?.text?.(toPdfSafeText(options.brandSubtitle), margin, 111);

  // Mission & Positioning Card
  let y = 132;
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(12);
  pdf?.text?.('01. Brand Mission & Core Identity', margin, y);
  y += 6;

  pdf?.setFillColor?.(248, 250, 248);
  pdf?.setDrawColor?.(203, 213, 225);
  const missionLines = pdf?.splitTextToSize?.(
    toPdfSafeText(options.missionStatement),
    contentWidth - 10
  ) ?? [toPdfSafeText(options.missionStatement)];
  const missionBoxHeight = Math.max(22, missionLines.length * 5.2 + 10);
  pdf?.roundedRect?.(margin, y, contentWidth, missionBoxHeight, 2, 2, 'FD');

  pdf?.setFont?.('helvetica', 'normal');
  pdf?.setFontSize?.(9.5);
  pdf?.setTextColor?.(30, 41, 59);
  pdf?.text?.(missionLines, margin + 5, y + 7);
  y += missionBoxHeight + 12;

  // Quick Brand Summary Grid
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(12);
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.text?.('Brand System At-a-Glance', margin, y);
  y += 6;

  const summaryItems = [
    ['Primary Lockups & Marks', `${options.coreLogos.length} Core Marks + ${options.customVariations.length} Custom Variations`],
    ['Official Color Palette', `${options.palette.length} Validated Swatches (Hex, RGB, HSL, WCAG)`],
    ['Active Typography Pairing', `${options.selectedFontPairing.displayFont} + ${options.selectedFontPairing.bodyFont}`],
    ['Approved Slogan', toPdfSafeText(options.brandSlogan)],
    ['Document Issue Date', generatedDate],
  ];

  summaryItems.forEach(([label, val], idx) => {
    pdf?.setFillColor?.(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    pdf?.setDrawColor?.(226, 232, 240);
    pdf?.rect?.(margin, y, contentWidth, 9, 'FD');
    pdf?.setFont?.('helvetica', 'bold');
    pdf?.setFontSize?.(8.5);
    pdf?.setTextColor?.(71, 85, 105);
    pdf?.text?.(label, margin + 4, y + 6);
    pdf?.setFont?.('helvetica', 'normal');
    pdf?.setTextColor?.(15, 23, 42);
    pdf?.text?.(toPdfSafeText(val).slice(0, 72), margin + 62, y + 6);
    y += 9;
  });

  y += 10;
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(11);
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.text?.('Contents', margin, y);
  y += 6;
  [
    'Page 1 - Cover, Mission Statement & System Summary',
    'Page 2 - Primary Logos, Secondary Marks & Stylistic Variations',
    'Page 3 - Official Color Palette, Hex Codes & WCAG Contrast Verification',
    'Page 4 - Typographic Hierarchy & Curated Font Pairings',
    'Page 5 - Brand Voice Guide, Taglines & Social Media Safe Zones',
  ].forEach((tocLine) => {
    pdf?.setFont?.('helvetica', 'normal');
    pdf?.setFontSize?.(9);
    pdf?.setTextColor?.(51, 65, 85);
    pdf?.text?.(tocLine, margin + 3, y);
    y += 5.5;
  });

  pdf?.setFontSize?.(7.5);
  pdf?.setTextColor?.(100, 116, 139);
  pdf?.text?.(`Page 1 of ${totalPages}`, pageWidth - margin, pageHeight - 6, { align: 'right' });

  // =====================================================
  // PAGE 2: LOGO ASSETS, SECONDARY MARKS & VARIATIONS
  // =====================================================
  pdf?.addPage?.();
  drawRunningChrome('02. Logo Suite & Custom Variations', 2, totalPages);

  y = 25;
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(14);
  pdf?.text?.('Primary Logos & Secondary Marks', margin, y);
  y += 5;
  pdf?.setFont?.('helvetica', 'normal');
  pdf?.setFontSize?.(8.5);
  pdf?.setTextColor?.(71, 85, 105);
  pdf?.text?.(
    'Maintain minimum clearspace equal to height of the emblem sun rays on all sides. Never distort proportions or alter contrast.',
    margin,
    y
  );
  y += 7;

  // Render Core 4 Logos in 2x2 grid
  const cardGap = 6;
  const cardW = (contentWidth - cardGap) / 2;
  const cardH = 54;

  options.coreLogos.slice(0, 4).forEach((logo, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const cx = margin + col * (cardW + cardGap);
    const cy = y + row * (cardH + cardGap);

    pdf?.setFillColor?.(255, 255, 255);
    pdf?.setDrawColor?.(203, 213, 225);
    pdf?.roundedRect?.(cx, cy, cardW, cardH, 2, 2, 'FD');

    const imgW = logo.target === 'secondary_monogram' ? 30 : 48;
    const imgH = 30;
    drawLogoAsset(logo, cx + (cardW - imgW) / 2, cy + 4, imgW, imgH);

    pdf?.setFont?.('helvetica', 'bold');
    pdf?.setFontSize?.(8.5);
    pdf?.setTextColor?.(15, 23, 42);
    pdf?.text?.(toPdfSafeText(logo.title).slice(0, 42), cx + 4, cy + 41);

    pdf?.setFont?.('helvetica', 'normal');
    pdf?.setFontSize?.(7.2);
    pdf?.setTextColor?.(100, 116, 139);
    pdf?.text?.(
      `${getLogoTargetLabel(logo.target)} - ${logo.surfaceBg} / ${logo.wordmarkColor}`,
      cx + 4,
      cy + 47
    );
  });

  y += 2 * (cardH + cardGap) + 6;

  // Custom / Requested Variations section
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(13);
  pdf?.text?.(`Stylistic Logo & Mark Variations (${options.customVariations.length})`, margin, y);
  y += 5;

  if (options.customVariations.length === 0) {
    pdf?.setFont?.('helvetica', 'normal');
    pdf?.setFontSize?.(8.5);
    pdf?.setTextColor?.(100, 116, 139);
    pdf?.text?.('No additional stylistic variations requested in this session.', margin, y + 4);
  } else {
    options.customVariations.slice(0, 6).forEach((variant, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const vx = margin + col * (cardW + cardGap);
      const vy = y + row * 44;
      if (vy + 42 > pageHeight - 16) return;

      pdf?.setFillColor?.(248, 250, 252);
      pdf?.setDrawColor?.(203, 213, 225);
      pdf?.roundedRect?.(vx, vy, cardW, 40, 2, 2, 'FD');

      const vW = variant.target === 'secondary_monogram' ? 24 : 36;
      drawLogoAsset(variant, vx + 4, vy + 4, vW, 24);

      pdf?.setFont?.('helvetica', 'bold');
      pdf?.setFontSize?.(8);
      pdf?.setTextColor?.(15, 23, 42);
      pdf?.text?.(toPdfSafeText(variant.title).slice(0, 30), vx + vW + 8, vy + 10);

      pdf?.setFont?.('helvetica', 'normal');
      pdf?.setFontSize?.(7);
      pdf?.setTextColor?.(71, 85, 105);
      pdf?.text?.(
        `${getLogoAestheticLabel(variant.aesthetic)} - ${variant.raysVariant}`,
        vx + vW + 8,
        vy + 16
      );

      const tweakLines =
        pdf?.splitTextToSize?.(toPdfSafeText(variant.tweaksNote), cardW - vW - 11) ?? [
          toPdfSafeText(variant.tweaksNote),
        ];
      pdf?.text?.(tweakLines.slice(0, 2), vx + vW + 8, vy + 22);

      // Tiny hex strip
      pdf?.setFont?.('courier', 'bold');
      pdf?.setFontSize?.(6.8);
      pdf?.setTextColor?.(21, 128, 61);
      pdf?.text?.(
        `${variant.surfaceBg} | ${variant.sunPrimary} | ${variant.leafPrimary}`,
        vx + 4,
        vy + 35
      );
    });
  }

  // =====================================================
  // PAGE 3: OFFICIAL COLOR PALETTE & HEX CODES
  // =====================================================
  pdf?.addPage?.();
  drawRunningChrome('03. Official Color Palette & WCAG', 3, totalPages);

  y = 25;
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(14);
  pdf?.text?.('Official Color Palette & Hex Specifications', margin, y);
  y += 5;
  pdf?.setFont?.('helvetica', 'normal');
  pdf?.setFontSize?.(8.5);
  pdf?.setTextColor?.(71, 85, 105);
  pdf?.text?.(
    '60% neutral canvas, 30% structural surfaces, 10% forest/solar accents. Contrast validated against WCAG AA/AAA.',
    margin,
    y
  );
  y += 8;

  options.palette.forEach((swatch) => {
    if (y + 30 > pageHeight - 16) return;
    const rgb = hexToRgb(swatch.hex) || { r: 15, g: 23, b: 42 };
    const hsl = hexToHsl(swatch.hex);
    const contrastDark = getContrastRatio(swatch.hex, '#082407');
    const contrastLight = getContrastRatio(swatch.hex, '#FFFFFF');
    const bestRatio = isColorLight(swatch.hex) ? contrastDark : contrastLight;
    const wcag = getWcagRating(bestRatio);

    // Container row
    pdf?.setFillColor?.(255, 255, 255);
    pdf?.setDrawColor?.(226, 232, 240);
    pdf?.roundedRect?.(margin, y, contentWidth, 27, 2, 2, 'FD');

    // True color swatch square
    pdf?.setFillColor?.(rgb.r, rgb.g, rgb.b);
    pdf?.setDrawColor?.(203, 213, 225);
    pdf?.roundedRect?.(margin + 3, y + 3, 28, 21, 1.5, 1.5, 'FD');

    // Hex label on swatch
    const textOnSwatch = isColorLight(swatch.hex) ? [15, 23, 42] : [255, 255, 255];
    pdf?.setTextColor?.(textOnSwatch[0], textOnSwatch[1], textOnSwatch[2]);
    pdf?.setFont?.('courier', 'bold');
    pdf?.setFontSize?.(8.5);
    pdf?.text?.(swatch.hex.toUpperCase(), margin + 17, y + 15, { align: 'center' });

    // Metadata text
    pdf?.setFont?.('helvetica', 'bold');
    pdf?.setFontSize?.(10);
    pdf?.setTextColor?.(15, 23, 42);
    pdf?.text?.(toPdfSafeText(swatch.name), margin + 36, y + 8);

    pdf?.setFont?.('helvetica', 'bold');
    pdf?.setFontSize?.(8);
    pdf?.setTextColor?.(21, 128, 61);
    pdf?.text?.(toPdfSafeText(swatch.role), margin + 36, y + 13.5);

    pdf?.setFont?.('helvetica', 'normal');
    pdf?.setFontSize?.(7.8);
    pdf?.setTextColor?.(71, 85, 105);
    const descLines = pdf?.splitTextToSize?.(toPdfSafeText(swatch.description), 88) ?? [
      toPdfSafeText(swatch.description),
    ];
    pdf?.text?.(descLines.slice(0, 2), margin + 36, y + 19);

    // Right technical values block
    pdf?.setFont?.('courier', 'bold');
    pdf?.setFontSize?.(8);
    pdf?.setTextColor?.(15, 23, 42);
    pdf?.text?.(`HEX: ${swatch.hex.toUpperCase()}`, pageWidth - margin - 4, y + 8, { align: 'right' });

    pdf?.setFont?.('courier', 'normal');
    pdf?.setFontSize?.(7.5);
    pdf?.setTextColor?.(71, 85, 105);
    pdf?.text?.(`RGB: ${rgb.r}, ${rgb.g}, ${rgb.b}`, pageWidth - margin - 4, y + 14, { align: 'right' });
    pdf?.text?.(`HSL: ${toPdfSafeText(hsl)}`, pageWidth - margin - 4, y + 19.5, { align: 'right' });
    pdf?.text?.(
      `WCAG ${wcag.score} (${bestRatio}:1 vs ${isColorLight(swatch.hex) ? 'Dark' : 'White'})`,
      pageWidth - margin - 4,
      y + 24.5,
      { align: 'right' }
    );

    y += 30;
  });

  // =====================================================
  // PAGE 4: TYPOGRAPHY PAIRINGS & TYPE SCALE
  // =====================================================
  pdf?.addPage?.();
  drawRunningChrome('04. Typography Pairings & Scale', 4, totalPages);

  y = 25;
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(14);
  pdf?.text?.('Active Font Pairing & Type Hierarchy', margin, y);
  y += 7;

  // Active selection callout card
  pdf?.setFillColor?.(8, 36, 7);
  pdf?.roundedRect?.(margin, y, contentWidth, 34, 2, 2, 'F');
  pdf?.setTextColor?.(91, 194, 43);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(8);
  pdf?.text?.('ACTIVE BRAND TYPOGRAPHY PAIRING', margin + 6, y + 8);

  pdf?.setTextColor?.(255, 255, 255);
  pdf?.setFontSize?.(13);
  pdf?.text?.(toPdfSafeText(options.selectedFontPairing.name), margin + 6, y + 16);

  pdf?.setFont?.('helvetica', 'normal');
  pdf?.setFontSize?.(9);
  pdf?.setTextColor?.(226, 232, 240);
  pdf?.text?.(
    `Display Font: ${options.selectedFontPairing.displayFont}   |   Body Font: ${options.selectedFontPairing.bodyFont}`,
    margin + 6,
    y + 23
  );
  pdf?.setFontSize?.(8);
  pdf?.setTextColor?.(163, 230, 53);
  pdf?.text?.(toPdfSafeText(options.selectedFontPairing.vibe), margin + 6, y + 29);

  y += 42;

  // Type Scale Specimen
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(11.5);
  pdf?.text?.('Type Scale Specimens', margin, y);
  y += 5;

  pdf?.setFillColor?.(248, 250, 252);
  pdf?.setDrawColor?.(226, 232, 240);
  pdf?.roundedRect?.(margin, y, contentWidth, 64, 2, 2, 'FD');

  pdf?.setFont?.('courier', 'bold');
  pdf?.setFontSize?.(7.5);
  pdf?.setTextColor?.(100, 116, 139);
  pdf?.text?.(`H1 DISPLAY (32px-40px) - ${options.selectedFontPairing.displayFont} Black`, margin + 5, y + 7);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(15);
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.text?.('Sustainable Careers for Dominica & the Nature Isle', margin + 5, y + 14.5);

  pdf?.setFont?.('courier', 'bold');
  pdf?.setFontSize?.(7.5);
  pdf?.setTextColor?.(100, 116, 139);
  pdf?.text?.(`H2 SECTION HEADER (20px-24px) - ${options.selectedFontPairing.displayFont} Bold`, margin + 5, y + 23);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(11.5);
  pdf?.setTextColor?.(30, 41, 59);
  pdf?.text?.('Empowering Talent Across Roseau, Portsmouth & 10 Parishes', margin + 5, y + 29.5);

  pdf?.setFont?.('courier', 'bold');
  pdf?.setFontSize?.(7.5);
  pdf?.setTextColor?.(100, 116, 139);
  pdf?.text?.(`BODY PROSE (14px-16px) - ${options.selectedFontPairing.bodyFont} Regular`, margin + 5, y + 38);
  pdf?.setFont?.('helvetica', 'normal');
  pdf?.setFontSize?.(9);
  pdf?.setTextColor?.(51, 65, 85);
  pdf?.text?.(
    'Transparent career infrastructure connecting regional talent and remote WIN visa professionals with vetted employers.',
    margin + 5,
    y + 44
  );

  pdf?.setFont?.('courier', 'bold');
  pdf?.setFontSize?.(7.5);
  pdf?.setTextColor?.(100, 116, 139);
  pdf?.text?.('TABULAR TELEMETRY (JetBrains Mono / tabular-nums)', margin + 5, y + 53);
  pdf?.setTextColor?.(21, 128, 61);
  pdf?.setFontSize?.(9);
  pdf?.text?.('EC$ 8,500 - 11,200 / month   |   ~ USD $3,148 - $4,148   |   2026-11-30', margin + 5, y + 59);

  y += 74;

  // Approved Pairings Directory
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(11.5);
  pdf?.text?.('All Approved Brand Font Pairings', margin, y);
  y += 6;

  options.allFontPairings.forEach((pairing) => {
    const isActive = pairing.id === options.selectedFontPairing.id;
    pdf?.setFillColor?.(isActive ? 236 : 255, isActive ? 253 : 255, isActive ? 245 : 255);
    pdf?.setDrawColor?.(isActive ? 21 : 203, isActive ? 128 : 213, isActive ? 61 : 225);
    pdf?.roundedRect?.(margin, y, contentWidth, 26, 2, 2, 'FD');

    pdf?.setFont?.('helvetica', 'bold');
    pdf?.setFontSize?.(9.5);
    pdf?.setTextColor?.(15, 23, 42);
    pdf?.text?.(
      `${toPdfSafeText(pairing.name)}${isActive ? ' [ACTIVE]' : ''}`,
      margin + 4,
      y + 7
    );

    pdf?.setFont?.('courier', 'bold');
    pdf?.setFontSize?.(8);
    pdf?.setTextColor?.(21, 128, 61);
    pdf?.text?.(
      `Display: ${pairing.displayFont}   |   Body: ${pairing.bodyFont}`,
      margin + 4,
      y + 13
    );

    pdf?.setFont?.('helvetica', 'normal');
    pdf?.setFontSize?.(8);
    pdf?.setTextColor?.(71, 85, 105);
    const pLines = pdf?.splitTextToSize?.(toPdfSafeText(pairing.description), contentWidth - 8) ?? [
      toPdfSafeText(pairing.description),
    ];
    pdf?.text?.(pLines.slice(0, 2), margin + 4, y + 19);

    y += 30;
  });

  // =====================================================
  // PAGE 5: BRAND VOICE, TAGLINES & SOCIAL SPECS
  // =====================================================
  pdf?.addPage?.();
  drawRunningChrome('05. Brand Voice & Social Specs', 5, totalPages);

  y = 25;
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(14);
  pdf?.text?.('Brand Voice & Messaging Guidelines', margin, y);
  y += 7;

  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(9.5);
  pdf?.text?.('Personality Descriptors', margin, y);
  y += 5;

  options.brandVoice.descriptors.slice(0, 3).forEach((desc, i) => {
    pdf?.setFont?.('helvetica', 'normal');
    pdf?.setFontSize?.(8.5);
    pdf?.setTextColor?.(30, 41, 59);
    const lines = pdf?.splitTextToSize?.(`0${i + 1}. ${toPdfSafeText(desc)}`, contentWidth - 4) ?? [
      toPdfSafeText(desc),
    ];
    pdf?.text?.(lines.slice(0, 2), margin + 2, y);
    y += lines.slice(0, 2).length * 4.5 + 2;
  });

  y += 3;
  pdf?.setFillColor?.(248, 250, 252);
  pdf?.setDrawColor?.(226, 232, 240);
  pdf?.roundedRect?.(margin, y, contentWidth, 48, 2, 2, 'FD');

  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(9);
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.text?.('Customer Interaction Tone-of-Voice Overview', margin + 4, y + 7);
  pdf?.setFont?.('helvetica', 'normal');
  pdf?.setFontSize?.(8.2);
  pdf?.setTextColor?.(51, 65, 85);
  const overviewLines =
    pdf?.splitTextToSize?.(toPdfSafeText(options.brandVoice.toneGuide.overview), contentWidth - 8) ?? [
      toPdfSafeText(options.brandVoice.toneGuide.overview),
    ];
  pdf?.text?.(overviewLines.slice(0, 2), margin + 4, y + 13);

  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(8);
  pdf?.setTextColor?.(21, 128, 61);
  pdf?.text?.('DO:', margin + 4, y + 25);
  pdf?.setTextColor?.(190, 18, 60);
  pdf?.text?.('AVOID:', margin + contentWidth / 2, y + 25);

  pdf?.setFont?.('helvetica', 'normal');
  pdf?.setFontSize?.(7.5);
  pdf?.setTextColor?.(51, 65, 85);
  options.brandVoice.toneGuide.doList.slice(0, 2).forEach((item, idx) => {
    const dl = pdf?.splitTextToSize?.(`- ${toPdfSafeText(item)}`, contentWidth / 2 - 8) ?? [item];
    pdf?.text?.(dl.slice(0, 2), margin + 4, y + 30 + idx * 8);
  });
  options.brandVoice.toneGuide.dontList.slice(0, 2).forEach((item, idx) => {
    const dl = pdf?.splitTextToSize?.(`- ${toPdfSafeText(item)}`, contentWidth / 2 - 8) ?? [item];
    pdf?.text?.(dl.slice(0, 2), margin + contentWidth / 2, y + 30 + idx * 8);
  });

  y += 55;
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(9.5);
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.text?.('Approved Tagline Options', margin, y);
  y += 5;
  options.brandVoice.taglines.slice(0, 3).forEach((tag, idx) => {
    pdf?.setFont?.('helvetica', 'normal');
    pdf?.setFontSize?.(8.5);
    pdf?.setTextColor?.(30, 41, 59);
    pdf?.text?.(`${idx + 1}. "${toPdfSafeText(tag)}"`, margin + 2, y);
    y += 5.5;
  });

  y += 6;
  pdf?.setFont?.('helvetica', 'bold');
  pdf?.setFontSize?.(11.5);
  pdf?.setTextColor?.(15, 23, 42);
  pdf?.text?.('Social Media Dimensions & Safe Zones', margin, y);
  y += 6;

  options.socialSpecs.forEach((spec) => {
    if (y + 24 > pageHeight - 14) return;
    pdf?.setFillColor?.(255, 255, 255);
    pdf?.setDrawColor?.(203, 213, 225);
    pdf?.roundedRect?.(margin, y, contentWidth, 21, 1.5, 1.5, 'FD');

    pdf?.setFont?.('helvetica', 'bold');
    pdf?.setFontSize?.(9);
    pdf?.setTextColor?.(15, 23, 42);
    pdf?.text?.(toPdfSafeText(spec.title), margin + 4, y + 6.5);

    pdf?.setFont?.('courier', 'bold');
    pdf?.setFontSize?.(7.8);
    pdf?.setTextColor?.(21, 128, 61);
    pdf?.text?.(`${toPdfSafeText(spec.dimensions)} (${spec.aspectRatio})`, pageWidth - margin - 4, y + 6.5, {
      align: 'right',
    });

    pdf?.setFont?.('helvetica', 'normal');
    pdf?.setFontSize?.(7.8);
    pdf?.setTextColor?.(71, 85, 105);
    const noteLines =
      pdf?.splitTextToSize?.(
        `${toPdfSafeText(spec.recommendedFormat)} - ${toPdfSafeText(spec.safeZoneNotes)}`,
        contentWidth - 8
      ) ?? [toPdfSafeText(spec.safeZoneNotes)];
    pdf?.text?.(noteLines.slice(0, 2), margin + 4, y + 12.5);

    y += 24;
  });

  return { fileName, pdf, totalPages };
}

export async function exportBrandBiblePdf(options: BrandBibleExportOptions): Promise<string> {
  const { fileName, pdf } = await buildBrandBiblePdfDocument(options);
  pdf.save(fileName);
  return fileName;
}
