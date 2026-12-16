import React from 'react';
import { DocumentTheme } from '../../services/documentTheme';
import { FileCheck2 } from 'lucide-react';

interface DocumentThemePreviewProps {
  theme: DocumentTheme;
  institutionName?: string;
  departmentName?: string;
}

const FONT_CSS_MAP: Record<DocumentTheme['fontFamily'], string> = {
  helvetica: "'Inter', 'Helvetica Neue', Arial, sans-serif",
  times: "Georgia, 'Times New Roman', Times, serif",
  courier: "'Courier New', Courier, monospace",
};

const SAMPLE_ROWS = [
  ['LIST-2026-0014', 'Algoritmos e Estruturas', 'Dr. Manuel Muntu', '28 / 30', '93%', 'PRESENTE'],
  ['LIST-2026-0013', 'Redes de Computadores', 'Dra. Ana Paula', '22 / 30', '73%', 'JUSTIFICADO'],
  ['LIST-2026-0012', 'Engenharia de Software', 'Prof. Carlos Silva', '26 / 30', '87%', 'PRESENTE'],
  ['LIST-2026-0011', 'Sistemas Operativos', 'Prof. João Pedro', '15 / 30', '50%', 'AUSENTE'],
];

export const DocumentThemePreview: React.FC<DocumentThemePreviewProps> = ({
  theme,
  institutionName,
  departmentName,
}) => {
  const resolvedInstitution = institutionName || theme.institutionName || 'Universidade Metropolita';
  const resolvedDept = departmentName || theme.departmentName || 'Coordenação Académica';
  const fontStack = FONT_CSS_MAP[theme.fontFamily] || FONT_CSS_MAP.helvetica;

  const logoHeightPx =
    theme.logoSize === 'small' ? 24 : theme.logoSize === 'large' ? 42 : 32;

  const headerPaddingClass =
    theme.headerHeight === 'compact'
      ? 'py-3 px-4'
      : theme.headerHeight === 'spacious'
      ? 'py-6 px-5'
      : 'py-4 px-4';

  const titleScalePx = Math.max(13, Math.min(22, Math.round(theme.titleFontSize * 0.92)));
  const subtitleScalePx = Math.max(9, Math.min(13, Math.round(theme.subtitleFontSize * 1.05)));
  const bodyScalePx = Math.max(8, Math.min(12, Math.round(theme.bodyFontSize * 1.05)));
  const cellPadPx = Math.max(4, Math.min(10, Math.round(theme.tableCellPadding * 1.8)));
  const borderWidthPx = Math.max(1, Math.round(theme.tableBorderWidth * 3));

  const todayFormatted = new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
    .format(new Date())
    .toUpperCase();

  const footerItems = [
    theme.footerCustomText?.trim(),
    theme.showInstitutionInFooter ? resolvedInstitution : null,
    theme.showPlatformBrand ? 'UniPresença' : null,
    `v${theme.version || 1}`,
  ].filter(Boolean);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
          <FileCheck2 className="w-3.5 h-3.5 text-blue-600" />
          Pré-visualização A4 em Tempo Real
        </span>
        <span>Identidade v{theme.version || 1}</span>
      </div>

      {/* Miniature A4 Paper Sheet */}
      <div
        className="rounded-xl border shadow-lg overflow-hidden transition-colors duration-150 flex flex-col justify-between min-h-[520px]"
        style={{
          backgroundColor: theme.backgroundColor,
          borderColor: theme.borderColor,
          fontFamily: fontStack,
          color: theme.textColor,
        }}
      >
        <div>
          {/* Top Brand Bar */}
          <div
            className="px-4 py-1.5 flex items-center justify-between text-[10px]"
            style={{
              backgroundColor: theme.primaryColor,
              color: theme.headerTitleColor,
              fontWeight: theme.fontWeight === 'bold' ? 700 : 400,
            }}
          >
            <span>{theme.showPlatformBrand ? 'UniPresença' : resolvedInstitution}</span>
            <span className="opacity-75 text-[9px]">A4 • Documento Oficial</span>
          </div>

          <div className="p-3.5 sm:p-4 space-y-3.5">
            {/* Hero Header Card */}
            <div
              className={`relative overflow-hidden ${headerPaddingClass}`}
              style={{
                backgroundColor: theme.headerBgColor,
                color: theme.headerTitleColor,
                borderLeft: `4px solid ${theme.accentColor}`,
              }}
            >
              {/* Centered Logo Mode */}
              {theme.showLogoInHeader && theme.logoDataUrl && theme.logoPosition === 'center' && (
                <div className="flex justify-center mb-2.5">
                  <img
                    src={theme.logoDataUrl}
                    alt="Logótipo institucional"
                    style={{ height: `${logoHeightPx}px`, maxWidth: '140px' }}
                    className="object-contain"
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                {/* Left side (Optional left logo + Title) */}
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {theme.showLogoInHeader && theme.logoDataUrl && theme.logoPosition === 'left' && (
                    <img
                      src={theme.logoDataUrl}
                      alt="Logótipo institucional"
                      style={{ height: `${logoHeightPx}px`, maxWidth: '110px' }}
                      className="object-contain flex-shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p
                      className="text-[9px] font-bold uppercase tracking-wider mb-1"
                      style={{ color: theme.accentColor }}
                    >
                      RELATÓRIO OFICIAL
                    </p>
                    <h4
                      className="leading-tight break-words"
                      style={{
                        fontSize: `${titleScalePx}px`,
                        fontWeight: theme.fontWeight === 'bold' ? 700 : 400,
                        color: theme.headerTitleColor,
                      }}
                    >
                      Relatório Académico de Assiduidade
                    </h4>
                    <p
                      className="mt-1 opacity-85"
                      style={{
                        fontSize: `${subtitleScalePx}px`,
                        color: theme.headerTitleColor,
                      }}
                    >
                      Documento institucional • {resolvedDept}
                    </p>
                  </div>
                </div>

                {/* Right side (Optional right logo + Metadata) */}
                <div className="flex flex-col sm:items-end text-left sm:text-right flex-shrink-0">
                  {theme.showLogoInHeader && theme.logoDataUrl && theme.logoPosition === 'right' && (
                    <img
                      src={theme.logoDataUrl}
                      alt="Logótipo institucional"
                      style={{ height: `${logoHeightPx}px`, maxWidth: '110px' }}
                      className="object-contain mb-2"
                    />
                  )}
                  {theme.showEmissionDate && (
                    <p className="text-[8.5px] font-bold uppercase tracking-wide opacity-90">
                      EMISSÃO | {todayFormatted}
                    </p>
                  )}
                  <p
                    className="text-[8px] font-bold uppercase mt-1"
                    style={{ color: theme.accentColor }}
                  >
                    COORDENAÇÃO ACADÉMICA
                  </p>
                  <p className="text-[10.5px] font-medium mt-0.5">{resolvedInstitution}</p>
                </div>
              </div>
            </div>

            {/* KPI Summary Cards */}
            <div
              className="grid grid-cols-3 bg-white"
              style={{
                border: `${borderWidthPx}px solid ${theme.borderColor}`,
              }}
            >
              {[
                { val: '09', label: 'LISTAS FECHADAS', color: theme.primaryColor },
                { val: '76%', label: 'ASSIDUIDADE MÉDIA', color: '#15803D' },
                { val: 'TODAS', label: 'ÂMBITO DO RELATÓRIO', color: theme.secondaryColor },
              ].map((kpi, i) => (
                <div
                  key={kpi.label}
                  className="p-2.5"
                  style={{
                    borderLeft: i > 0 ? `${borderWidthPx}px solid ${theme.borderColor}` : undefined,
                  }}
                >
                  <p
                    className="text-sm leading-none"
                    style={{
                      color: kpi.color,
                      fontWeight: theme.fontWeight === 'bold' ? 700 : 600,
                    }}
                  >
                    {kpi.val}
                  </p>
                  <p
                    className="text-[7.5px] uppercase tracking-wide mt-1.5"
                    style={{ color: theme.mutedTextColor }}
                  >
                    {kpi.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Section Title */}
            <div>
              <h5
                className="text-xs mb-1.5"
                style={{
                  color: theme.primaryColor,
                  fontWeight: theme.fontWeight === 'bold' ? 700 : 600,
                }}
              >
                Registo das sessões letivas
              </h5>

              {/* Sample Table */}
              <div className="overflow-x-auto">
                <table
                  className="w-full border-collapse"
                  style={{
                    fontSize: `${bodyScalePx}px`,
                    border: `${borderWidthPx}px solid ${theme.borderColor}`,
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        backgroundColor: theme.tableHeaderColor,
                        color: theme.tableHeaderTextColor,
                      }}
                    >
                      {['Código', 'Cadeira', 'Docente', 'Pres.', 'Taxa', 'Estado'].map((h) => (
                        <th
                          key={h}
                          className="text-left uppercase font-bold tracking-wide"
                          style={{
                            padding: `${cellPadPx}px 6px`,
                            fontSize: `${Math.max(7.5, bodyScalePx - 1)}px`,
                            border: `${borderWidthPx}px solid ${theme.tableHeaderColor}`,
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {SAMPLE_ROWS.map((row, rIdx) => {
                      const isAlt = rIdx % 2 === 1;
                      const status = row[5];
                      const statusColor =
                        status === 'PRESENTE'
                          ? '#15803D'
                          : status === 'JUSTIFICADO'
                          ? '#B45309'
                          : '#B91C1C';

                      return (
                        <tr
                          key={row[0]}
                          style={{
                            backgroundColor: isAlt ? theme.tableAltRowColor : '#FFFFFF',
                          }}
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              style={{
                                padding: `${cellPadPx}px 6px`,
                                border: `${borderWidthPx}px solid ${theme.borderColor}`,
                                color: cIdx === 5 ? statusColor : theme.textColor,
                                fontWeight: cIdx === 0 || cIdx === 4 || cIdx === 5 ? 700 : 400,
                              }}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="mx-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[8px]"
          style={{
            borderTop: `${borderWidthPx}px solid ${theme.borderColor}`,
            color: theme.mutedTextColor,
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {theme.showLogoInFooter && theme.logoDataUrl && (
              <img
                src={theme.logoDataUrl}
                alt="Logo rodapé"
                className="h-4 w-auto object-contain flex-shrink-0"
              />
            )}
            <span className="truncate">{footerItems.join('  •  ')}</span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {theme.showEmissionDate && (
              <span>Emitido em {new Date().toLocaleDateString('pt-PT')}</span>
            )}
            {theme.showPageNumbers && <span>Página 1 de 1</span>}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 leading-relaxed">
        Pré-visualização sincronizada com o motor de PDFs. Alterações só entram em vigor nos documentos emitidos após guardar.
      </p>
    </div>
  );
};
