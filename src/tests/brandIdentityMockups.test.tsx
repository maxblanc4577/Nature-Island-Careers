import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BrandIdentityGenerator,
  OFFICIAL_BRAND_PALETTE,
  FONT_PAIRING_PRESETS,
  SOCIAL_SPECS,
  DEFAULT_MISSION_STATEMENT,
  DEFAULT_BRAND_VOICE,
} from '../components/BrandIdentityGenerator';
import {
  getContrastRatio,
  getWcagRating,
  hexToRgb,
  hexToHsl,
  isColorLight,
} from '../utils/colorUtils';
import {
  buildLogoSvgMarkup,
  getOfficialCoreBrandConfigs,
  STARTER_LOGO_VARIATIONS,
  synthesizeLogoVariation,
} from '../utils/logoVariations';
import {
  buildBrandBiblePdfDocument,
  buildBrandBiblePdfFilename,
} from '../utils/generateBrandBiblePdf';

describe('Brand Identity Generator & Social Media Profile Mockups', () => {
  it('defines the official brand color palette with authentic Dominica hues', () => {
    expect(OFFICIAL_BRAND_PALETTE.length).toBeGreaterThanOrEqual(7);

    const forestGreen = OFFICIAL_BRAND_PALETTE.find((c) => c.hex.toLowerCase() === '#082407');
    const emeraldGreen = OFFICIAL_BRAND_PALETTE.find((c) => c.hex.toLowerCase() === '#15803d');
    const natureLime = OFFICIAL_BRAND_PALETTE.find((c) => c.hex.toLowerCase() === '#5bc22b');
    const goldenSun = OFFICIAL_BRAND_PALETTE.find((c) => c.hex.toLowerCase() === '#f59e0b');

    expect(forestGreen).toBeDefined();
    expect(forestGreen?.name).toContain('Forest Green');
    expect(emeraldGreen).toBeDefined();
    expect(natureLime).toBeDefined();
    expect(goldenSun).toBeDefined();
  });

  it('calculates WCAG contrast ratios and ratings accurately for brand palette colors', () => {
    const forestOnWhite = getContrastRatio('#082407', '#FFFFFF');
    expect(forestOnWhite).toBeGreaterThanOrEqual(7.0);
    const rating = getWcagRating(forestOnWhite);
    expect(rating.score).toBe('AAA');
    expect(rating.pass).toBe(true);

    const rgb = hexToRgb('#082407');
    expect(rgb).toEqual({ r: 8, g: 36, b: 7 });

    const hsl = hexToHsl('#082407');
    expect(hsl).toContain('°');
    expect(isColorLight('#082407')).toBe(false);
    expect(isColorLight('#F8FAF8')).toBe(true);
  });

  it('provides curated font pairings suitable for the brand identity', () => {
    expect(FONT_PAIRING_PRESETS.length).toBeGreaterThanOrEqual(3);
    const defaultPairing = FONT_PAIRING_PRESETS[0];
    expect(defaultPairing.displayFont).toBe('Plus Jakarta Sans');
    expect(defaultPairing.bodyFont).toBe('DM Sans');
  });

  it('includes specifications for Facebook Cover, Twitter Header, and Instagram Profile', () => {
    expect(SOCIAL_SPECS.facebook.dimensions).toContain('820 × 312');
    expect(SOCIAL_SPECS.twitter.dimensions).toContain('1500 × 500');
    expect(SOCIAL_SPECS.instagram.dimensions).toContain('1080 × 1080');
  });

  it('synthesizes primary and secondary logo variations from aesthetic presets and stylistic tweaks', () => {
    const primarySharp = synthesizeLogoVariation({
      target: 'primary',
      aesthetic: 'geometric_cleantech',
      tweaks: 'Sharp geometric sun rays, thick bold outlines, invert to light limestone background',
    });

    expect(primarySharp.target).toBe('primary');
    expect(primarySharp.raysVariant).toBe('sharp');
    expect(primarySharp.strokeWidth).toBe(7.5);
    expect(primarySharp.surfaceBg).toBe('#F8FAF8');

    const primarySvg = buildLogoSvgMarkup(primarySharp);
    expect(primarySvg).toContain('<svg');
    expect(primarySvg).toContain('NATURE ISLAND');
    expect(primarySvg).toContain('CAREERS');

    const monoEmblem = synthesizeLogoVariation({
      target: 'secondary_emblem',
      aesthetic: 'official_forest',
      tweaks: 'Monochrome charcoal ink with circular badge frame',
    });
    expect(monoEmblem.monochrome).toBe(true);
    expect(monoEmblem.containerShape).toBe('circle');

    const emblemSvg = buildLogoSvgMarkup(monoEmblem);
    expect(emblemSvg).toContain('<circle');

    const monogram = synthesizeLogoVariation({
      target: 'secondary_monogram',
      aesthetic: 'civic_gold',
      tweaks: 'Gold foil solar halo',
    });
    const monogramSvg = buildLogoSvgMarkup(monogram);
    expect(monogramSvg).toContain('NIC');
    expect(monogramSvg).toContain('DOMINICA');
  });

  it('exports the complete Brand Bible dashboard into a multi-page formatted PDF document', async () => {
    const fileName = buildBrandBiblePdfFilename('Nature Island Careers');
    expect(fileName).toMatch(/^Nature_Island_Careers_Brand_Bible_\d{4}-\d{2}-\d{2}\.pdf$/);

    const { pdf, totalPages } = await buildBrandBiblePdfDocument({
      brandName: 'Nature Island Careers',
      brandSlogan: 'Connecting Dominica to Sustainable Career Opportunities',
      brandSubtitle: 'Geothermal Energy · Eco-Tourism · Remote WIN',
      missionStatement: DEFAULT_MISSION_STATEMENT,
      palette: OFFICIAL_BRAND_PALETTE,
      selectedFontPairing: FONT_PAIRING_PRESETS[0],
      allFontPairings: FONT_PAIRING_PRESETS,
      brandVoice: DEFAULT_BRAND_VOICE,
      coreLogos: getOfficialCoreBrandConfigs(),
      customVariations: STARTER_LOGO_VARIATIONS,
      socialSpecs: Object.values(SOCIAL_SPECS),
    });

    expect(totalPages).toBe(5);
    expect(pdf.getNumberOfPages()).toBe(5);

    const pdfBytes = new Uint8Array(pdf.output('arraybuffer'));
    const headerStr = String.fromCharCode(...pdfBytes.slice(0, 5));
    expect(headerStr).toBe('%PDF-');

    const rawPdfText = new TextDecoder('latin1').decode(pdfBytes);
    expect(rawPdfText).toContain('#082407');
    expect(rawPdfText).toContain('#15803D');
    expect(rawPdfText).toContain('#5BC22B');
    expect(rawPdfText).toContain('Plus Jakarta Sans');
    expect(rawPdfText).toContain('DM Sans');
    expect(rawPdfText).toContain('Playfair Display');
  });

  it('renders the complete BrandIdentityGenerator component with logo studio, PDF export, and social mockups', () => {
    const html = renderToStaticMarkup(
      React.createElement(BrandIdentityGenerator, {
        onClose: () => {},
      })
    );

    expect(html).toContain('brand-identity-generator-root');
    expect(html).toContain('Brand Identity &amp; Social Mockup Studio');

    // Tab buttons & Header PDF export CTA
    expect(html).toContain('tab-all-mockups');
    expect(html).toContain('tab-logos-variations');
    expect(html).toContain('export-brand-bible-pdf-btn');
    expect(html).toContain('tab-facebook-cover');
    expect(html).toContain('tab-twitter-header');
    expect(html).toContain('tab-instagram-profile');
    expect(html).toContain('tab-color-palette');
    expect(html).toContain('tab-typography');

    // Logo & Mark Variation Studio assertions
    expect(html).toContain('logo-variation-studio-section');
    expect(html).toContain('logo-variation-workbench');
    expect(html).toContain('logo-tweak-input');
    expect(html).toContain('generate-logo-variation-btn');
    expect(html).toContain('logo-variations-gallery');

    // Facebook Cover Mockup assertions
    expect(html).toContain('facebook-cover-mockup-section');
    expect(html).toContain('Facebook Page Cover Photo Mockup');
    expect(html).toContain('820 × 312 px');
    expect(html).toContain('Nature Island Careers 🇩🇲');
    expect(html).toContain('fb-safe-zone-overlay');

    // Twitter Header Mockup assertions
    expect(html).toContain('twitter-header-mockup-section');
    expect(html).toContain('Twitter / X Header Banner Mockup');
    expect(html).toContain('1500 × 500 px');
    expect(html).toContain('@NatureIslandJobs');
    expect(html).toContain('24.8K');
    expect(html).toContain('twitter-safe-zone-overlay');

    // Instagram Profile Mockup assertions
    expect(html).toContain('instagram-profile-mockup-section');
    expect(html).toContain('Instagram Profile Picture &amp; Grid Translation');
    expect(html).toContain('instagram-circular-avatar');
    expect(html).toContain('natureislandcareers');
    expect(html).toContain('Hot Jobs');
    expect(html).toContain('Salaries');

    // Brand Palette assertions
    expect(html).toContain('brand-palette-section');
    expect(html).toContain('Dominican Forest Green');
    expect(html).toContain('#082407');
    expect(html).toContain('Emerald Rainforest');
    expect(html).toContain('#15803D');

    // Typography section assertions
    expect(html).toContain('brand-typography-section');
    expect(html).toContain('Dominica Typographic Hierarchy &amp; Pairings');

    // Brand Voice section assertions
    expect(html).toContain('tab-brand-voice');
    expect(html).toContain('brand-voice-section');
    expect(html).toContain('Brand Voice');
    expect(html).toContain('Three Core Personality Descriptors');
    expect(html).toContain('brand-voice-descriptor-0');
    expect(html).toContain('brand-voice-descriptor-1');
    expect(html).toContain('brand-voice-descriptor-2');
    expect(html).toContain('brand-voice-tone-guide');
    expect(html).toContain('Tone-of-Voice Guide for Customer Interactions');
    expect(html).toContain('brand-voice-tagline-0');
    expect(html).toContain('brand-voice-tagline-1');
    expect(html).toContain('brand-voice-tagline-2');
  });
});
