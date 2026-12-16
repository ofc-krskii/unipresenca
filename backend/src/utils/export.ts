import jsPDF from 'jspdf';
import autoTable, { CellHookData, Styles, UserOptions } from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  DEFAULT_DOCUMENT_THEME,
  DocumentTheme,
  getActiveDocumentTheme,
  getContrastRatio,
  getPreparedLogoSync,
  hexToRgb,
  PreparedLogo,
  prepareLogoForPdf,
} from '../services/documentTheme';
import { api } from '../services/api';

export function exportToExcel(data: any[], fileName: string, sheetName = 'Dados') {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

// ============================================================================
// UniPresença Document Theme Engine (PDF Generation)
// ============================================================================

export type PdfTone = 'default' | 'success' | 'warning' | 'danger' | 'muted';

export interface PdfIndicator {
  label: string;
  value: string | number;
  tone?: PdfTone;
}

export interface PdfMetadataItem {
  label: string;
  value: string;
}

export interface PdfColumnConfig {
  align?: 'left' | 'center' | 'right';
  width?: number;
  bold?: boolean;
}

export interface InstitutionalPdfOptions {
  documentType?: string;
  title: string;
  subtitle?: string;
  unit?: string;
  institution?: string;
  period?: string;
  scope?: string;
  issuedAt?: Date;
  indicators?: PdfIndicator[];
  metadata?: PdfMetadataItem[];
  sectionTitle?: string;
  headers: string[];
  rows: (string | number)[][];
  columnConfigs?: Record<number, PdfColumnConfig>;
  note?: string;
  footerLeft?: string;
  fileName: string;
  orientation?: 'portrait' | 'landscape' | 'auto';
  emptyMessage?: string;
  /** Override active institutional theme (used by Coordinator Live Preview) */
  themeOverride?: DocumentTheme;
  /** Skip recording an emission snapshot in DB (used for preview test PDFs) */
  disableEmissionLog?: boolean;
}

const SEMANTIC_COLORS = {
  success: [21, 128, 61] as [number, number, number],
  warning: [180, 83, 9] as [number, number, number],
  danger: [185, 28, 28] as [number, number, number],
};

const PT_MONTHS_UPPER = [
  'JANEIRO',
  'FEVEREIRO',
  'MARÇO',
  'ABRIL',
  'MAIO',
  'JUNHO',
  'JULHO',
  'AGOSTO',
  'SETEMBRO',
  'OUTUBRO',
  'NOVEMBRO',
  'DEZEMBRO',
];

function sanitizePdfText(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return String(value)
    .replace(/\u00A0/g, ' ')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/≠/g, '!=')
    .replace(/✓/g, 'OK')
    .replace(/[✕✗]/g, 'X');
}

function formatLongDatePtUpper(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = PT_MONTHS_UPPER[date.getMonth()] || '';
  const year = date.getFullYear();
  return `${day} DE ${month} DE ${year}`;
}

function formatShortDatePt(date: Date): string {
  return date.toLocaleDateString('pt-PT');
}

function chooseOrientation(
  headers: string[],
  rows: (string | number)[][],
  requested?: 'portrait' | 'landscape' | 'auto',
): 'portrait' | 'landscape' {
  if (requested === 'portrait' || requested === 'landscape') return requested;
  if (headers.length >= 6) return 'landscape';
  if (headers.length === 5) {
    const sampleWidths = headers.map((h, idx) => {
      const maxCell = rows.slice(0, 20).reduce((max, r) => {
        const len = sanitizePdfText(r[idx]).length;
        return len > max ? len : max;
      }, h.length);
      return maxCell;
    });
    const totalChars = sampleWidths.reduce((a, b) => a + b, 0);
    if (totalChars > 92) return 'landscape';
  }
  return 'portrait';
}

function inferColumnAlignment(
  header: string,
  colIdx: number,
  rows: (string | number)[][],
): 'left' | 'center' | 'right' {
  const h = header.toLowerCase();
  if (
    /^(nº|qtd|presentes|ausências|justificadas|total|alunos|vagas|aulas|presentes \/ total)/.test(
      h,
    ) ||
    /(taxa|frequência|nota|semestre|data|fecho|hora)/.test(h)
  ) {
    return 'center';
  }
  if (colIdx > 0 && rows.length > 0) {
    const sample = rows
      .slice(0, 10)
      .map((r) => sanitizePdfText(r[colIdx]).trim())
      .filter((s) => s !== '' && s !== '—');
    if (sample.length > 0 && sample.every((s) => /^[\d\s/%+\-.,:]+$/.test(s))) {
      return 'center';
    }
  }
  return 'left';
}

function fitTextSize(
  doc: jsPDF,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
): number {
  let size = startSize;
  doc.setFontSize(size);
  while (size > minSize && doc.getTextWidth(text) > maxWidth) {
    size -= 0.75;
    doc.setFontSize(size);
  }
  return size;
}

function paintPageBackground(
  doc: jsPDF,
  pageWidth: number,
  pageHeight: number,
  theme: DocumentTheme,
) {
  const bg = hexToRgb(theme.backgroundColor, [255, 255, 255]);
  if (bg[0] !== 255 || bg[1] !== 255 || bg[2] !== 255) {
    doc.setFillColor(...bg);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
  }
}

function drawTopBrandBar(
  doc: jsPDF,
  pageWidth: number,
  marginX: number,
  theme: DocumentTheme,
  brandLeftLabel: string,
  continuationTitle?: string,
) {
  const primaryRgb = hexToRgb(theme.primaryColor, [23, 59, 112]);
  doc.setFillColor(...primaryRgb);
  doc.rect(0, 0, pageWidth, 8.2, 'F');

  doc.setFont(theme.fontFamily, theme.fontWeight);
  doc.setFontSize(9.5);
  doc.setTextColor(...hexToRgb(theme.headerTitleColor, [255, 255, 255]));
  doc.text(sanitizePdfText(brandLeftLabel), marginX, 5.5);

  if (continuationTitle) {
    doc.setFont(theme.fontFamily, 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(220, 231, 244);
    const maxW = pageWidth - marginX * 2 - 48;
    const clipped = doc.splitTextToSize(sanitizePdfText(continuationTitle), maxW)[0] || '';
    doc.text(clipped, pageWidth - marginX, 5.4, { align: 'right' });
  }
}

function drawFooter(
  doc: jsPDF,
  pageNumber: number,
  totalPages: number,
  pageWidth: number,
  pageHeight: number,
  marginX: number,
  theme: DocumentTheme,
  footerLeftText: string,
  issuedAt: Date,
  preparedLogo: PreparedLogo | null,
) {
  const lineY = pageHeight - 13;
  const textY = pageHeight - 7.6;

  doc.setDrawColor(...hexToRgb(theme.borderColor, [216, 224, 234]));
  doc.setLineWidth(0.3);
  doc.line(marginX, lineY, pageWidth - marginX, lineY);

  let leftX = marginX;
  if (theme.showLogoInFooter && preparedLogo) {
    const fH = 5.4;
    let fW = fH * preparedLogo.aspectRatio;
    let drawH = fH;
    if (fW > 20) {
      fW = 20;
      drawH = fW / preparedLogo.aspectRatio;
    }
    const logoY = lineY + (13 - drawH) / 2 - 0.5;
    doc.addImage(preparedLogo.pngDataUrl, 'PNG', leftX, logoY, fW, drawH);
    leftX += fW + 3;
  }

  doc.setFont(theme.fontFamily, 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...hexToRgb(theme.mutedTextColor, [102, 112, 133]));

  const rightParts: string[] = [];
  if (theme.showEmissionDate) {
    rightParts.push(`Emitido em ${formatShortDatePt(issuedAt)}`);
  }
  if (theme.showPageNumbers) {
    rightParts.push(`Página ${pageNumber} de ${totalPages}`);
  }
  const rightText = rightParts.join('  •  ');
  const rightWidth = rightText ? doc.getTextWidth(rightText) + 6 : 0;

  const maxLeftW = Math.max(40, pageWidth - marginX - leftX - rightWidth);
  const clippedLeft = doc.splitTextToSize(sanitizePdfText(footerLeftText), maxLeftW)[0] || '';
  doc.text(clippedLeft, leftX, textY);

  if (rightText) {
    doc.text(rightText, pageWidth - marginX, textY, { align: 'right' });
  }
}

function getLogoDimensionsForHeader(
  preparedLogo: PreparedLogo,
  logoSize: DocumentTheme['logoSize'],
): { width: number; height: number } {
  const baseH = logoSize === 'small' ? 8.5 : logoSize === 'large' ? 16 : 12;
  let drawH = baseH;
  let drawW = drawH * preparedLogo.aspectRatio;
  const maxW = logoSize === 'small' ? 32 : logoSize === 'large' ? 52 : 42;
  if (drawW > maxW) {
    drawW = maxW;
    drawH = drawW / preparedLogo.aspectRatio;
  }
  return { width: drawW, height: drawH };
}

function buildPdfWithPreparedLogo(
  options: InstitutionalPdfOptions,
  theme: DocumentTheme,
  preparedLogo: PreparedLogo | null,
): void {
  const {
    documentType = 'RELATÓRIO OFICIAL',
    title,
    subtitle,
    unit,
    institution,
    period,
    scope,
    issuedAt = new Date(),
    indicators,
    metadata,
    sectionTitle,
    headers,
    rows,
    columnConfigs,
    note,
    footerLeft,
    fileName,
    orientation: requestedOrientation = 'auto',
    emptyMessage = 'Nenhum registo disponível para os critérios selecionados.',
    disableEmissionLog = false,
  } = options;

  const resolvedInstitution = institution || theme.institutionName || undefined;
  const orientation = chooseOrientation(headers, rows, requestedOrientation);
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  doc.setProperties({
    title: sanitizePdfText(title),
    subject: sanitizePdfText(documentType),
    author: resolvedInstitution ? sanitizePdfText(resolvedInstitution) : 'UniPresença',
    creator: `UniPresença (Theme v${theme.version})`,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const primaryRgb = hexToRgb(theme.primaryColor, [23, 59, 112]);
  const accentRgb = hexToRgb(theme.accentColor, [197, 164, 93]);
  const textRgb = hexToRgb(theme.textColor, [29, 41, 57]);
  const mutedRgb = hexToRgb(theme.mutedTextColor, [102, 112, 133]);
  const borderRgb = hexToRgb(theme.borderColor, [216, 224, 234]);
  const headerBgRgb = hexToRgb(theme.headerBgColor, primaryRgb);
  const headerTitleRgb = hexToRgb(theme.headerTitleColor, [255, 255, 255]);
  const tableHeaderBgRgb = hexToRgb(theme.tableHeaderColor, primaryRgb);
  const tableHeaderTextRgb = hexToRgb(theme.tableHeaderTextColor, [255, 255, 255]);
  const tableAltRowRgb = hexToRgb(theme.tableAltRowColor, [238, 243, 248]);

  const brandLeftLabel = theme.showPlatformBrand
    ? 'UniPresença'
    : resolvedInstitution || 'Documento Institucional';

  paintPageBackground(doc, pageWidth, pageHeight, theme);
  drawTopBrandBar(doc, pageWidth, marginX, theme, brandLeftLabel);

  // ── 1. HERO HEADER CARD ─────────────────────────────────────────────────────
  const heroY = 13.5;
  const heroPadX = 8.5;
  const heroPadY =
    theme.headerHeight === 'compact' ? 5 : theme.headerHeight === 'spacious' ? 9.5 : 7;
  const minHeroH =
    theme.headerHeight === 'compact' ? 24 : theme.headerHeight === 'spacious' ? 36 : 30;

  const headerLogoDims =
    theme.showLogoInHeader && preparedLogo
      ? getLogoDimensionsForHeader(preparedLogo, theme.logoSize)
      : null;

  const logoIsCentered = Boolean(headerLogoDims && theme.logoPosition === 'center');
  const logoIsLeft = Boolean(headerLogoDims && theme.logoPosition === 'left');
  const logoIsRight = Boolean(headerLogoDims && theme.logoPosition === 'right');

  const leftLogoOffset = logoIsLeft && headerLogoDims ? headerLogoDims.width + 5.5 : 0;
  const leftTextX = marginX + heroPadX + 1.5 + leftLogoOffset;
  const rightColX = marginX + contentWidth * 0.62;
  const leftColWidth = Math.max(45, rightColX - 6 - leftTextX);
  const rightColWidth = marginX + contentWidth - heroPadX - rightColX;

  const titleFontSize = Math.min(24, Math.max(14, Number(theme.titleFontSize) || 17));
  const subtitleFontSize = Math.min(13, Math.max(8, Number(theme.subtitleFontSize) || 9));
  const titleLineHeight = titleFontSize * 0.4;
  const subtitleLineHeight = subtitleFontSize * 0.45;

  doc.setFont(theme.fontFamily, theme.fontWeight);
  doc.setFontSize(titleFontSize);
  const titleLines: string[] = doc.splitTextToSize(sanitizePdfText(title), leftColWidth);

  let subtitleLines: string[] = [];
  if (subtitle) {
    doc.setFont(theme.fontFamily, 'normal');
    doc.setFontSize(subtitleFontSize);
    subtitleLines = doc.splitTextToSize(sanitizePdfText(subtitle), leftColWidth);
  }

  const centerLogoOffsetY = logoIsCentered && headerLogoDims ? headerLogoDims.height + 4.5 : 0;
  const rightLogoOffsetY = logoIsRight && headerLogoDims ? headerLogoDims.height + 3.5 : 0;

  const leftTextHeight =
    4.5 +
    titleLines.length * titleLineHeight +
    (subtitleLines.length > 0 ? 2 + subtitleLines.length * subtitleLineHeight : 0);
  const leftBlockHeight = Math.max(
    leftTextHeight,
    logoIsLeft && headerLogoDims ? headerLogoDims.height : 0,
  );

  const emissionText = theme.showEmissionDate
    ? `EMISSÃO | ${formatLongDatePtUpper(issuedAt)}`
    : '';
  doc.setFont(theme.fontFamily, 'bold');
  doc.setFontSize(8);
  const emissionLines: string[] = emissionText
    ? doc.splitTextToSize(emissionText, rightColWidth)
    : [];

  const unitUpper = unit ? sanitizePdfText(unit.toUpperCase()) : '';
  const unitLines: string[] = unitUpper ? doc.splitTextToSize(unitUpper, rightColWidth) : [];

  let instLines: string[] = [];
  if (resolvedInstitution) {
    doc.setFont(theme.fontFamily, 'normal');
    doc.setFontSize(10.2);
    instLines = doc.splitTextToSize(sanitizePdfText(resolvedInstitution), rightColWidth);
  }

  const extraRightParts: string[] = [];
  if (period) extraRightParts.push(`PERÍODO: ${sanitizePdfText(period)}`);
  if (scope) extraRightParts.push(`ÂMBITO: ${sanitizePdfText(scope)}`);

  const rightTextHeight =
    rightLogoOffsetY +
    emissionLines.length * 3.8 +
    (unitLines.length > 0 || instLines.length > 0
      ? (emissionLines.length > 0 ? 4 : 0) + unitLines.length * 3.6 + instLines.length * 4.4
      : 0) +
    (extraRightParts.length > 0 ? 2.5 + extraRightParts.length * 3.8 : 0);

  const heroHeight = Math.max(
    minHeroH,
    centerLogoOffsetY + Math.max(leftBlockHeight, rightTextHeight) + heroPadY * 2,
  );

  // Hero container + subtle left accent bar
  doc.setFillColor(...headerBgRgb);
  doc.rect(marginX, heroY, contentWidth, heroHeight, 'F');
  doc.setFillColor(...accentRgb);
  doc.rect(marginX, heroY, 1.8, heroHeight, 'F');

  // Render Header Logo (if enabled)
  if (headerLogoDims && preparedLogo) {
    if (logoIsLeft) {
      doc.addImage(
        preparedLogo.pngDataUrl,
        'PNG',
        marginX + heroPadX + 1.5,
        heroY + heroPadY,
        headerLogoDims.width,
        headerLogoDims.height,
      );
    } else if (logoIsCentered) {
      doc.addImage(
        preparedLogo.pngDataUrl,
        'PNG',
        marginX + (contentWidth - headerLogoDims.width) / 2,
        heroY + heroPadY,
        headerLogoDims.width,
        headerLogoDims.height,
      );
    } else if (logoIsRight) {
      doc.addImage(
        preparedLogo.pngDataUrl,
        'PNG',
        marginX + contentWidth - heroPadX - headerLogoDims.width,
        heroY + heroPadY,
        headerLogoDims.width,
        headerLogoDims.height,
      );
    }
  }

  // Render Left Column
  const eyebrowContrast = getContrastRatio(theme.accentColor, theme.headerBgColor);
  const eyebrowRgb: [number, number, number] =
    eyebrowContrast >= 3.2 ? accentRgb : [210, 224, 240];

  let leftY = heroY + heroPadY + centerLogoOffsetY + 2.5;
  doc.setFont(theme.fontFamily, 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...eyebrowRgb);
  doc.text(sanitizePdfText(documentType.toUpperCase()), leftTextX, leftY);

  leftY += 6.2;
  doc.setFont(theme.fontFamily, theme.fontWeight);
  doc.setFontSize(titleFontSize);
  doc.setTextColor(...headerTitleRgb);
  titleLines.forEach((line) => {
    doc.text(line, leftTextX, leftY);
    leftY += titleLineHeight;
  });

  if (subtitleLines.length > 0) {
    leftY += 0.5;
    doc.setFont(theme.fontFamily, 'normal');
    doc.setFontSize(subtitleFontSize);
    doc.setTextColor(...headerTitleRgb);
    subtitleLines.forEach((line) => {
      doc.text(line, leftTextX, leftY);
      leftY += subtitleLineHeight;
    });
  }

  // Render Right Column
  let rightY = heroY + heroPadY + centerLogoOffsetY + rightLogoOffsetY + 2.5;
  if (emissionLines.length > 0) {
    doc.setFont(theme.fontFamily, 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...headerTitleRgb);
    emissionLines.forEach((line) => {
      doc.text(line, rightColX, rightY);
      rightY += 3.8;
    });
  }

  if (unitLines.length > 0 || instLines.length > 0) {
    if (emissionLines.length > 0) rightY += 3.8;
    if (unitLines.length > 0) {
      doc.setFont(theme.fontFamily, 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(...eyebrowRgb);
      unitLines.forEach((line) => {
        doc.text(line, rightColX, rightY);
        rightY += 3.6;
      });
    }
    if (instLines.length > 0) {
      doc.setFont(theme.fontFamily, 'normal');
      doc.setFontSize(10.2);
      doc.setTextColor(...headerTitleRgb);
      instLines.forEach((line) => {
        doc.text(line, rightColX, rightY);
        rightY += 4.4;
      });
    }
  }

  if (extraRightParts.length > 0) {
    rightY += 1.8;
    doc.setFont(theme.fontFamily, 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...eyebrowRgb);
    extraRightParts.forEach((part) => {
      const wrapped = doc.splitTextToSize(part, rightColWidth);
      wrapped.forEach((line: string) => {
        doc.text(line, rightColX, rightY);
        rightY += 3.6;
      });
    });
  }

  let cursorY = heroY + heroHeight + 5;

  // ── 2. SUMMARY KPI STRIP ────────────────────────────────────────────────────
  if (indicators && indicators.length > 0) {
    const visibleIndicators = indicators.slice(0, 4);
    const count = visibleIndicators.length;
    const cardW = contentWidth / count;
    const cardPadX = 5;

    let maxLabelLines = 1;
    visibleIndicators.forEach((ind) => {
      doc.setFont(theme.fontFamily, 'normal');
      doc.setFontSize(7.2);
      const lLines = doc.splitTextToSize(
        sanitizePdfText(ind.label.toUpperCase()),
        cardW - cardPadX * 2,
      );
      if (lLines.length > maxLabelLines) maxLabelLines = lLines.length;
    });

    const kpiHeight = 14.5 + maxLabelLines * 3.4;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.3);
    doc.rect(marginX, cursorY, contentWidth, kpiHeight, 'FD');

    visibleIndicators.forEach((ind, idx) => {
      const cardX = marginX + idx * cardW;
      if (idx > 0) {
        doc.setDrawColor(...borderRgb);
        doc.setLineWidth(0.25);
        doc.line(cardX, cursorY, cardX, cursorY + kpiHeight);
      }

      const valText = sanitizePdfText(ind.value);
      doc.setFont(theme.fontFamily, theme.fontWeight);
      const fittedSize = fitTextSize(doc, valText, cardW - cardPadX * 2, 15, 9.5);
      doc.setFontSize(fittedSize);

      const toneRgb =
        ind.tone === 'success'
          ? SEMANTIC_COLORS.success
          : ind.tone === 'warning'
          ? SEMANTIC_COLORS.warning
          : ind.tone === 'danger'
          ? SEMANTIC_COLORS.danger
          : ind.tone === 'muted'
          ? mutedRgb
          : primaryRgb;

      doc.setTextColor(...toneRgb);
      doc.text(valText, cardX + cardPadX, cursorY + 8.5);

      doc.setFont(theme.fontFamily, 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(...mutedRgb);
      const labelLines: string[] = doc.splitTextToSize(
        sanitizePdfText(ind.label.toUpperCase()),
        cardW - cardPadX * 2,
      );
      labelLines.forEach((line, lIdx) => {
        doc.text(line, cardX + cardPadX, cursorY + 13.5 + lIdx * 3.4);
      });
    });

    cursorY += kpiHeight + 5.5;
  }

  // ── 3. OPTIONAL METADATA STRIP ──────────────────────────────────────────────
  if (metadata && metadata.length > 0) {
    const cleanMeta = metadata.filter((m) => m.value && m.value.trim() !== '');
    if (cleanMeta.length > 0) {
      const cols = Math.min(cleanMeta.length, orientation === 'landscape' ? 4 : 2);
      const rowsCount = Math.ceil(cleanMeta.length / cols);
      const colW = contentWidth / cols;
      const cellPadX = 4.5;

      const rowHeights: number[] = [];
      for (let r = 0; r < rowsCount; r++) {
        let maxLines = 1;
        for (let c = 0; c < cols; c++) {
          const item = cleanMeta[r * cols + c];
          if (!item) continue;
          doc.setFont(theme.fontFamily, 'bold');
          doc.setFontSize(8.2);
          const vLines = doc.splitTextToSize(sanitizePdfText(item.value), colW - cellPadX * 2);
          if (vLines.length > maxLines) maxLines = vLines.length;
        }
        rowHeights.push(6 + maxLines * 3.8);
      }

      const metaHeight = rowHeights.reduce((a, b) => a + b, 0) + 2;

      doc.setFillColor(...tableAltRowRgb);
      doc.setDrawColor(...borderRgb);
      doc.setLineWidth(0.25);
      doc.rect(marginX, cursorY, contentWidth, metaHeight, 'FD');

      let mY = cursorY + 4.5;
      for (let r = 0; r < rowsCount; r++) {
        for (let c = 0; c < cols; c++) {
          const item = cleanMeta[r * cols + c];
          if (!item) continue;
          const x = marginX + c * colW + cellPadX;

          doc.setFont(theme.fontFamily, 'bold');
          doc.setFontSize(6.8);
          doc.setTextColor(...mutedRgb);
          doc.text(sanitizePdfText(item.label.toUpperCase()), x, mY);

          doc.setFont(theme.fontFamily, 'bold');
          doc.setFontSize(8.2);
          doc.setTextColor(...textRgb);
          const vLines: string[] = doc.splitTextToSize(
            sanitizePdfText(item.value),
            colW - cellPadX * 2,
          );
          vLines.forEach((line, lIdx) => {
            doc.text(line, x, mY + 3.8 + lIdx * 3.8);
          });
        }
        mY += rowHeights[r];
      }

      cursorY += metaHeight + 5.5;
    }
  }

  // ── 4. SECTION HEADING ──────────────────────────────────────────────────────
  if (sectionTitle) {
    doc.setFont(theme.fontFamily, theme.fontWeight);
    doc.setFontSize(11.8);
    doc.setTextColor(...primaryRgb);
    doc.text(sanitizePdfText(sectionTitle), marginX, cursorY + 2);
    cursorY += 5.5;
  }

  // ── 5. DATA TABLE OR EMPTY STATE ────────────────────────────────────────────
  const sanitizedHeaders = headers.map((h) => sanitizePdfText(h).toUpperCase());
  const sanitizedRows = rows.map((row) => row.map((cell) => sanitizePdfText(cell)));

  if (sanitizedRows.length === 0) {
    doc.setFillColor(...tableAltRowRgb);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.3);
    doc.rect(marginX, cursorY, contentWidth, 18, 'FD');
    doc.setFont(theme.fontFamily, 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...mutedRgb);
    doc.text(sanitizePdfText(emptyMessage), marginX + contentWidth / 2, cursorY + 10.5, {
      align: 'center',
    });
    cursorY += 23;
  } else {
    const columnStyles: Record<number, Partial<Styles>> = {};
    headers.forEach((h, idx) => {
      const cfg = columnConfigs?.[idx];
      const align = cfg?.align || inferColumnAlignment(h, idx, rows);
      const style: Partial<Styles> = {
        halign: align,
        valign: 'middle',
      };
      if (cfg?.width) style.cellWidth = cfg.width;
      if (cfg?.bold) style.fontStyle = 'bold';
      columnStyles[idx] = style;
    });

    const baseBodyFontSize = Math.min(11, Math.max(7, Number(theme.bodyFontSize) || 8.5));
    const effectiveBodyFontSize =
      headers.length >= 9 ? Math.max(7.2, baseBodyFontSize - 0.8) : baseBodyFontSize;
    const cellPadding = Math.min(5.5, Math.max(1.8, Number(theme.tableCellPadding) || 3));
    const borderWidth = Math.min(0.8, Math.max(0.1, Number(theme.tableBorderWidth) || 0.2));

    const tableOptions: UserOptions = {
      startY: cursorY,
      margin: { top: 14, right: marginX, bottom: 18, left: marginX },
      head: [sanitizedHeaders],
      body: sanitizedRows,
      theme: 'grid',
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      styles: {
        font: theme.fontFamily,
        fontSize: effectiveBodyFontSize,
        cellPadding: { top: cellPadding, right: 2.8, bottom: cellPadding, left: 2.8 },
        textColor: textRgb,
        lineColor: borderRgb,
        lineWidth: borderWidth,
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles: {
        fillColor: tableHeaderBgRgb,
        textColor: tableHeaderTextRgb,
        fontStyle: 'bold',
        fontSize: Math.max(7, effectiveBodyFontSize - 0.8),
        cellPadding: { top: cellPadding + 0.4, right: 2.8, bottom: cellPadding + 0.4, left: 2.8 },
        lineColor: tableHeaderBgRgb,
        lineWidth: borderWidth,
        valign: 'middle',
      },
      alternateRowStyles: {
        fillColor: tableAltRowRgb,
      },
      columnStyles,
      didParseCell: (data: CellHookData) => {
        if (data.section === 'body') {
          const raw = String(data.cell.raw ?? '').trim();
          const upper = raw.toUpperCase();
          if (
            upper === 'PRESENTE' ||
            upper === 'ATIVO' ||
            upper === 'CONCLUÍDO' ||
            upper === 'EM AULA'
          ) {
            data.cell.styles.textColor = SEMANTIC_COLORS.success;
            data.cell.styles.fontStyle = 'bold';
          } else if (upper === 'JUSTIFICADO' || upper === 'PENDENTE') {
            data.cell.styles.textColor = SEMANTIC_COLORS.warning;
            data.cell.styles.fontStyle = 'bold';
          } else if (upper === 'AUSENTE' || upper === 'INATIVO') {
            data.cell.styles.textColor = SEMANTIC_COLORS.danger;
            data.cell.styles.fontStyle = 'bold';
          } else if (upper === 'SEM AULA') {
            data.cell.styles.textColor = mutedRgb;
          } else if (/^\d{1,3}%$/.test(raw)) {
            data.cell.styles.fontStyle = 'bold';
          }
        }
      },
      didDrawPage: (data) => {
        if (data.pageNumber > 1) {
          paintPageBackground(doc, pageWidth, pageHeight, theme);
          drawTopBrandBar(doc, pageWidth, marginX, theme, brandLeftLabel, title);
        }
      },
    };

    autoTable(doc, tableOptions);
    cursorY = ((doc as any).lastAutoTable?.finalY ?? cursorY) + 5;
  }

  // ── 6. CONTEXTUAL NOTE BELOW TABLE ──────────────────────────────────────────
  if (note && note.trim() !== '') {
    doc.setFont(theme.fontFamily, 'normal');
    doc.setFontSize(7.8);
    const noteLines: string[] = doc.splitTextToSize(sanitizePdfText(note), contentWidth);
    const noteHeight = noteLines.length * 3.8;

    if (cursorY + noteHeight > pageHeight - 17) {
      doc.addPage();
      paintPageBackground(doc, pageWidth, pageHeight, theme);
      drawTopBrandBar(doc, pageWidth, marginX, theme, brandLeftLabel, title);
      cursorY = 16;
    }

    doc.setTextColor(...mutedRgb);
    noteLines.forEach((line) => {
      doc.text(line, marginX, cursorY);
      cursorY += 3.8;
    });
  }

  // ── 7. CONSISTENT FOOTER ON EVERY PAGE ──────────────────────────────────────
  const totalPages = doc.getNumberOfPages();
  const footerParts: string[] = [];
  if (footerLeft) {
    footerParts.push(footerLeft);
  } else {
    if (theme.footerCustomText?.trim()) footerParts.push(theme.footerCustomText.trim());
    if (theme.showInstitutionInFooter && resolvedInstitution) footerParts.push(resolvedInstitution);
    if (unit?.trim()) footerParts.push(unit.trim().toUpperCase());
    if (theme.showPlatformBrand) footerParts.push('UniPresença');
    footerParts.push(`v${theme.version || 1}`);
  }
  const resolvedFooterLeft = footerParts.join('  •  ');

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    drawFooter(
      doc,
      page,
      totalPages,
      pageWidth,
      pageHeight,
      marginX,
      theme,
      resolvedFooterLeft,
      issuedAt,
      preparedLogo,
    );
  }

  doc.save(`${fileName}.pdf`);

  // Non-blocking emission version tracking (for immutable theme traceability)
  if (
    !disableEmissionLog &&
    typeof window !== 'undefined' &&
    (localStorage.getItem('unipresenca_token') || sessionStorage.getItem('unipresenca_token'))
  ) {
    void api
      .recordDocumentEmission({
        documentType,
        title,
        fileName,
      })
      .catch(() => {});
  }
}

export function exportInstitutionalPDF(options: InstitutionalPdfOptions): void {
  const theme: DocumentTheme = {
    ...DEFAULT_DOCUMENT_THEME,
    ...(options.themeOverride || getActiveDocumentTheme()),
  };

  const cachedLogo = theme.logoDataUrl ? getPreparedLogoSync(theme.logoDataUrl) : null;

  if (theme.logoDataUrl && !cachedLogo) {
    // Ensure PNG/SVG logo is rasterized cleanly with exact aspect ratio before building PDF
    void prepareLogoForPdf(theme.logoDataUrl).then((prepared) => {
      buildPdfWithPreparedLogo(options, theme, prepared);
    });
    return;
  }

  buildPdfWithPreparedLogo(options, theme, cachedLogo);
}

// ============================================================================
// Backward-compatible wrappers
// ============================================================================

export function exportAttendanceReportToPDF(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  fileName: string,
  extraInfo?: string,
  extraOptions?: Partial<InstitutionalPdfOptions>,
) {
  exportInstitutionalPDF({
    documentType: 'RELATÓRIO OFICIAL',
    title,
    headers,
    rows,
    fileName,
    note: extraInfo,
    ...extraOptions,
  });
}

export function exportToPDF(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  fileName: string,
  extraInfo?: string,
  _systemTitle?: string,
  extraOptions?: Partial<InstitutionalPdfOptions>,
) {
  exportInstitutionalPDF({
    documentType: 'DOCUMENTO ACADÉMICO',
    title,
    headers,
    rows,
    fileName,
    note: extraInfo,
    ...extraOptions,
  });
}
