export type LogoPosition = 'left' | 'center' | 'right';
export type LogoSize = 'small' | 'medium' | 'large';
export type HeaderHeight = 'compact' | 'comfortable' | 'spacious';
export type PdfFontFamily = 'helvetica' | 'times' | 'courier';
export type PdfFontWeight = 'normal' | 'bold';

export interface DocumentTheme {
  id?: string | null;
  departmentId?: string;
  departmentName?: string;
  departmentCode?: string;
  institutionName?: string;
  isCustomized: boolean;
  version: number;

  // Color Palette (#RRGGBB)
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  tableHeaderColor: string;
  tableAltRowColor: string;

  // Logo
  logoDataUrl: string | null;
  logoMimeType?: string | null;
  logoPosition: LogoPosition;
  logoSize: LogoSize;
  showLogoInHeader: boolean;
  showLogoInFooter: boolean;
  logoMaxSizeKb: number;

  // Header
  headerBgColor: string;
  headerTitleColor: string;
  headerHeight: HeaderHeight;

  // Typography
  fontFamily: PdfFontFamily;
  titleFontSize: number;
  subtitleFontSize: number;
  bodyFontSize: number;
  fontWeight: PdfFontWeight;

  // Table
  tableHeaderTextColor: string;
  tableBorderWidth: number;
  tableCellPadding: number;

  // Footer
  showInstitutionInFooter: boolean;
  showPageNumbers: boolean;
  footerCustomText: string;
  showEmissionDate: boolean;
  showPlatformBrand: boolean;
}

export const DEFAULT_DOCUMENT_THEME: DocumentTheme = {
  isCustomized: false,
  version: 1,

  primaryColor: '#173B70',
  secondaryColor: '#24558C',
  accentColor: '#C5A45D',
  backgroundColor: '#FFFFFF',
  textColor: '#1D2939',
  mutedTextColor: '#667085',
  borderColor: '#D8E0EA',
  tableHeaderColor: '#173B70',
  tableAltRowColor: '#EEF3F8',

  logoDataUrl: null,
  logoMimeType: null,
  logoPosition: 'left',
  logoSize: 'medium',
  showLogoInHeader: true,
  showLogoInFooter: false,
  logoMaxSizeKb: 1024,

  headerBgColor: '#173B70',
  headerTitleColor: '#FFFFFF',
  headerHeight: 'comfortable',

  fontFamily: 'helvetica',
  titleFontSize: 17,
  subtitleFontSize: 9,
  bodyFontSize: 9,
  fontWeight: 'bold',

  tableHeaderTextColor: '#FFFFFF',
  tableBorderWidth: 0.2,
  tableCellPadding: 3.0,

  showInstitutionInFooter: true,
  showPageNumbers: true,
  footerCustomText: 'DOCUMENTO INSTITUCIONAL',
  showEmissionDate: true,
  showPlatformBrand: true,
};

export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function isValidHexColor(hex: string): boolean {
  return HEX_COLOR_REGEX.test((hex || '').trim());
}

export function hexToRgb(hex: string, fallback: [number, number, number] = [23, 59, 112]): [number, number, number] {
  const clean = (hex || '').trim();
  if (!HEX_COLOR_REGEX.test(clean)) return fallback;
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  return [r, g, b];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hexToRgb(hex1));
  const l2 = relativeLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

// ============================================================================
// Logo Preloader & Aspect-Ratio Preserving PNG Converter (PNG/JPG/SVG -> PNG)
// ============================================================================

export interface PreparedLogo {
  pngDataUrl: string;
  width: number;
  height: number;
  aspectRatio: number;
}

const preparedLogoCache = new Map<string, PreparedLogo>();
let activeTheme: DocumentTheme = { ...DEFAULT_DOCUMENT_THEME };
const STORAGE_PREFIX = 'unipresenca_doc_theme';

export async function prepareLogoForPdf(logoDataUrl: string | null | undefined): Promise<PreparedLogo | null> {
  if (!logoDataUrl || typeof window === 'undefined') return null;
  const cached = preparedLogoCache.get(logoDataUrl);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const natW = img.naturalWidth || 240;
        const natH = img.naturalHeight || 240;
        const aspectRatio = natW / natH;

        const maxDim = 640;
        let targetW = natW;
        let targetH = natH;
        if (targetW < 180 && targetH < 180) {
          const scale = 320 / Math.max(targetW, targetH);
          targetW = Math.round(targetW * scale);
          targetH = Math.round(targetH * scale);
        } else if (targetW > maxDim || targetH > maxDim) {
          const scale = maxDim / Math.max(targetW, targetH);
          targetW = Math.round(targetW * scale);
          targetH = Math.round(targetH * scale);
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, targetW);
        canvas.height = Math.max(1, targetH);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const pngDataUrl = canvas.toDataURL('image/png');
        const prepared: PreparedLogo = {
          pngDataUrl,
          width: canvas.width,
          height: canvas.height,
          aspectRatio,
        };
        preparedLogoCache.set(logoDataUrl, prepared);
        resolve(prepared);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = logoDataUrl;
  });
}

export function getPreparedLogoSync(logoDataUrl: string | null | undefined): PreparedLogo | null {
  if (!logoDataUrl) return null;
  return preparedLogoCache.get(logoDataUrl) || null;
}

export function setActiveDocumentTheme(theme: Partial<DocumentTheme> | null | undefined): DocumentTheme {
  const merged: DocumentTheme = {
    ...DEFAULT_DOCUMENT_THEME,
    ...(theme || {}),
  };
  activeTheme = merged;

  if (merged.logoDataUrl) {
    void prepareLogoForPdf(merged.logoDataUrl);
  }

  try {
    if (typeof sessionStorage !== 'undefined' && merged.departmentId) {
      sessionStorage.setItem(`${STORAGE_PREFIX}:${merged.departmentId}`, JSON.stringify(merged));
    }
  } catch {
    // Ignore storage quota issues for large logos
  }

  return merged;
}

export function getActiveDocumentTheme(departmentId?: string): DocumentTheme {
  if (activeTheme.departmentId && (!departmentId || activeTheme.departmentId === departmentId)) {
    return activeTheme;
  }

  if (departmentId && typeof sessionStorage !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(`${STORAGE_PREFIX}:${departmentId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as DocumentTheme;
        activeTheme = { ...DEFAULT_DOCUMENT_THEME, ...parsed };
        if (activeTheme.logoDataUrl) {
          void prepareLogoForPdf(activeTheme.logoDataUrl);
        }
        return activeTheme;
      }
    } catch {
      // Ignore parse errors
    }
  }

  return activeTheme;
}

export function clearActiveDocumentTheme(): void {
  activeTheme = { ...DEFAULT_DOCUMENT_THEME };
  try {
    if (typeof sessionStorage !== 'undefined') {
      Object.keys(sessionStorage).forEach((key) => {
        if (key.startsWith(STORAGE_PREFIX)) {
          sessionStorage.removeItem(key);
        }
      });
    }
  } catch {
    // Ignore storage errors
  }
}
