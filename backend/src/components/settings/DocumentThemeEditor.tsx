import React, { useEffect, useMemo, useRef, useState } from 'react';
import Swal from 'sweetalert2';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  History,
  ImagePlus,
  Layout,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Table2,
  Trash2,
  Type,
  UploadCloud,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  DEFAULT_DOCUMENT_THEME,
  DocumentTheme,
  getContrastRatio,
  HeaderHeight,
  isValidHexColor,
  LogoPosition,
  LogoSize,
  PdfFontFamily,
  PdfFontWeight,
  prepareLogoForPdf,
  setActiveDocumentTheme,
} from '../../services/documentTheme';
import { exportInstitutionalPDF } from '../../utils/export';
import { DocumentThemePreview } from './DocumentThemePreview';

type HexFieldKey =
  | 'primaryColor'
  | 'secondaryColor'
  | 'accentColor'
  | 'backgroundColor'
  | 'textColor'
  | 'mutedTextColor'
  | 'borderColor'
  | 'tableHeaderColor'
  | 'tableAltRowColor'
  | 'headerBgColor'
  | 'headerTitleColor'
  | 'tableHeaderTextColor';

interface HexFieldMeta {
  key: HexFieldKey;
  label: string;
  hint: string;
}

const PALETTE_FIELDS: HexFieldMeta[] = [
  { key: 'primaryColor', label: 'Cor Primária Institucional', hint: 'Faixa de topo, títulos e KPIs' },
  { key: 'secondaryColor', label: 'Cor Secundária Institucional', hint: 'Apoio visual e indicadores' },
  { key: 'accentColor', label: 'Cor de Destaque', hint: 'Filete lateral e etiquetas do cabeçalho' },
  { key: 'backgroundColor', label: 'Fundo dos Documentos', hint: 'Fundo geral da página A4' },
  { key: 'textColor', label: 'Texto Principal', hint: 'Conteúdo e células da tabela' },
  { key: 'mutedTextColor', label: 'Texto Secundário', hint: 'Rótulos, notas e rodapé' },
  { key: 'borderColor', label: 'Bordas e Divisórias', hint: 'Contornos de cartões e tabelas' },
  { key: 'tableHeaderColor', label: 'Cabeçalho das Tabelas', hint: 'Fundo da linha de cabeçalho' },
  { key: 'tableAltRowColor', label: 'Linhas Alternadas', hint: 'Fundo alternado para leitura' },
];

const QUICK_PRESETS: { name: string; patch: Partial<DocumentTheme> }[] = [
  {
    name: 'UniPresença Clássico',
    patch: {
      primaryColor: '#173B70',
      secondaryColor: '#24558C',
      accentColor: '#C5A45D',
      backgroundColor: '#FFFFFF',
      textColor: '#1D2939',
      mutedTextColor: '#667085',
      borderColor: '#D8E0EA',
      tableHeaderColor: '#173B70',
      tableAltRowColor: '#EEF3F8',
      headerBgColor: '#173B70',
      headerTitleColor: '#FFFFFF',
      tableHeaderTextColor: '#FFFFFF',
    },
  },
  {
    name: 'Verde Académico',
    patch: {
      primaryColor: '#14532D',
      secondaryColor: '#166534',
      accentColor: '#D97706',
      backgroundColor: '#FFFFFF',
      textColor: '#1E293B',
      mutedTextColor: '#64748B',
      borderColor: '#D1DFD6',
      tableHeaderColor: '#14532D',
      tableAltRowColor: '#F0FDF4',
      headerBgColor: '#14532D',
      headerTitleColor: '#FFFFFF',
      tableHeaderTextColor: '#FFFFFF',
    },
  },
  {
    name: 'Bordô & Grafite',
    patch: {
      primaryColor: '#7F1D1D',
      secondaryColor: '#475569',
      accentColor: '#CA8A04',
      backgroundColor: '#FFFFFF',
      textColor: '#1F2937',
      mutedTextColor: '#6B7280',
      borderColor: '#E5E7EB',
      tableHeaderColor: '#7F1D1D',
      tableAltRowColor: '#FEF2F2',
      headerBgColor: '#7F1D1D',
      headerTitleColor: '#FFFFFF',
      tableHeaderTextColor: '#FFFFFF',
    },
  },
];

interface HexColorControlProps {
  label: string;
  hint?: string;
  value: string;
  onChange: (next: string) => void;
}

const HexColorControl: React.FC<HexColorControlProps> = ({ label, hint, value, onChange }) => {
  const valid = isValidHexColor(value);
  const pickerValue = valid ? value : '#173B70';

  return (
    <div
      className={`p-2.5 rounded-xl border transition ${
        valid ? 'border-slate-200/80 bg-slate-50/50' : 'border-rose-300 bg-rose-50/40'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-semibold text-slate-800 leading-tight">{label}</span>
        <span
          className="w-4 h-4 rounded-md border border-slate-300 flex-shrink-0 shadow-inner"
          style={{ backgroundColor: pickerValue }}
          title={value}
        />
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={pickerValue}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label={label}
          className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer bg-white p-0.5 flex-shrink-0"
        />
        <input
          type="text"
          value={value}
          maxLength={7}
          onChange={(e) => {
            let v = e.target.value.toUpperCase().replace(/[^#0-9A-F]/g, '');
            if (v && !v.startsWith('#')) v = `#${v}`;
            onChange(v);
          }}
          placeholder="#173B70"
          className={`w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border bg-white focus:outline-none focus:ring-2 ${
            valid
              ? 'border-slate-200 text-slate-800 focus:ring-blue-500/20 focus:border-blue-500'
              : 'border-rose-400 text-rose-700 focus:ring-rose-500/20'
          }`}
        />
      </div>

      {!valid ? (
        <p className="text-[10px] text-rose-600 font-medium mt-1">Formato inválido (#RRGGBB)</p>
      ) : hint ? (
        <p className="text-[10px] text-slate-400 mt-1 truncate">{hint}</p>
      ) : null}
    </div>
  );
};

export const DocumentThemeEditor: React.FC = () => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [savedTheme, setSavedTheme] = useState<DocumentTheme>(DEFAULT_DOCUMENT_THEME);
  const [draft, setDraft] = useState<DocumentTheme>(DEFAULT_DOCUMENT_THEME);
  const [emissions, setEmissions] = useState<any[]>([]);
  const [showEmissions, setShowEmissions] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    void loadTheme();
  }, []);

  const loadTheme = async () => {
    setLoading(true);
    try {
      const [themeData, emissionLogs] = await Promise.all([
        api.getDocumentTheme(),
        api.getDocumentEmissions(12).catch(() => []),
      ]);
      const normalized: DocumentTheme = { ...DEFAULT_DOCUMENT_THEME, ...themeData };
      setSavedTheme(normalized);
      setDraft(normalized);
      setActiveDocumentTheme(normalized);
      setEmissions(emissionLogs || []);
      if (normalized.logoDataUrl) {
        void prepareLogoForPdf(normalized.logoDataUrl);
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Não foi possível carregar a identidade visual dos documentos.',
      });
    } finally {
      setLoading(false);
    }
  };

  const isDirty = useMemo(() => {
    return JSON.stringify(draft) !== JSON.stringify(savedTheme);
  }, [draft, savedTheme]);

  const invalidHexFields = useMemo(() => {
    const keys: HexFieldKey[] = [
      ...PALETTE_FIELDS.map((f) => f.key),
      'headerBgColor',
      'headerTitleColor',
      'tableHeaderTextColor',
    ];
    return keys.filter((k) => !isValidHexColor(draft[k]));
  }, [draft]);

  const contrastWarnings = useMemo(() => {
    const warnings: string[] = [];
    if (isValidHexColor(draft.textColor) && isValidHexColor(draft.backgroundColor)) {
      const ratio = getContrastRatio(draft.textColor, draft.backgroundColor);
      if (ratio < 4.5) {
        warnings.push(`Texto principal sobre fundo (${ratio}:1) abaixo do recomendado (4.5:1).`);
      }
    }
    if (isValidHexColor(draft.headerTitleColor) && isValidHexColor(draft.headerBgColor)) {
      const ratio = getContrastRatio(draft.headerTitleColor, draft.headerBgColor);
      if (ratio < 4.5) {
        warnings.push(`Título do cabeçalho sobre fundo do cabeçalho (${ratio}:1) com baixo contraste.`);
      }
    }
    if (isValidHexColor(draft.tableHeaderTextColor) && isValidHexColor(draft.tableHeaderColor)) {
      const ratio = getContrastRatio(draft.tableHeaderTextColor, draft.tableHeaderColor);
      if (ratio < 4.5) {
        warnings.push(`Texto do cabeçalho da tabela (${ratio}:1) com baixo contraste.`);
      }
    }
    return warnings;
  }, [draft]);

  const updateField = <K extends keyof DocumentTheme>(key: K, value: DocumentTheme[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoFile = async (file: File | undefined | null) => {
    if (!file) return;
    setLogoError(null);

    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
    const lowerName = file.name.toLowerCase();
    const isSvgExt = lowerName.endsWith('.svg');
    const isValidType = allowedTypes.includes(file.type) || isSvgExt;

    if (!isValidType) {
      setLogoError('Formato não suportado. Envie um ficheiro PNG, JPG, JPEG ou SVG.');
      return;
    }

    const maxBytes = (draft.logoMaxSizeKb || 1024) * 1024;
    if (file.size > maxBytes) {
      setLogoError(`O ficheiro excede o limite configurado de ${draft.logoMaxSizeKb || 1024} KB.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      if (file.type === 'image/svg+xml' || isSvgExt) {
        // Basic client-side check before backend strict SVG sanitization
        const raw = atob(dataUrl.split(',')[1] || '');
        if (/<script/i.test(raw)) {
          setLogoError('Ficheiro SVG rejeitado por conter scripts incorporados.');
          return;
        }
      }
      await prepareLogoForPdf(dataUrl);
      setDraft((prev) => ({
        ...prev,
        logoDataUrl: dataUrl,
        logoMimeType: file.type || (isSvgExt ? 'image/svg+xml' : 'image/png'),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (invalidHexFields.length > 0) {
      setFeedback({
        type: 'error',
        text: 'Corrija os códigos HEX inválidos (#RRGGBB) antes de guardar.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const updated = await api.updateDocumentTheme({
        primaryColor: draft.primaryColor,
        secondaryColor: draft.secondaryColor,
        accentColor: draft.accentColor,
        backgroundColor: draft.backgroundColor,
        textColor: draft.textColor,
        mutedTextColor: draft.mutedTextColor,
        borderColor: draft.borderColor,
        tableHeaderColor: draft.tableHeaderColor,
        tableAltRowColor: draft.tableAltRowColor,
        logoDataUrl: draft.logoDataUrl,
        logoPosition: draft.logoPosition,
        logoSize: draft.logoSize,
        showLogoInHeader: draft.showLogoInHeader,
        showLogoInFooter: draft.showLogoInFooter,
        logoMaxSizeKb: Number(draft.logoMaxSizeKb) || 1024,
        headerBgColor: draft.headerBgColor,
        headerTitleColor: draft.headerTitleColor,
        headerHeight: draft.headerHeight,
        fontFamily: draft.fontFamily,
        titleFontSize: Number(draft.titleFontSize),
        subtitleFontSize: Number(draft.subtitleFontSize),
        bodyFontSize: Number(draft.bodyFontSize),
        fontWeight: draft.fontWeight,
        tableHeaderTextColor: draft.tableHeaderTextColor,
        tableBorderWidth: Number(draft.tableBorderWidth),
        tableCellPadding: Number(draft.tableCellPadding),
        showInstitutionInFooter: draft.showInstitutionInFooter,
        showPageNumbers: draft.showPageNumbers,
        footerCustomText: draft.footerCustomText,
        showEmissionDate: draft.showEmissionDate,
        showPlatformBrand: draft.showPlatformBrand,
      });

      const normalized: DocumentTheme = { ...DEFAULT_DOCUMENT_THEME, ...updated };
      setSavedTheme(normalized);
      setDraft(normalized);
      setActiveDocumentTheme(normalized);
      if (normalized.logoDataUrl) {
        await prepareLogoForPdf(normalized.logoDataUrl);
      }
      setFeedback({
        type: 'success',
        text: `Identidade visual guardada (v${normalized.version}) e aplicada a todos os documentos da instituição.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Erro ao guardar a identidade visual dos documentos.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Restaurar identidade padrão?',
      text: 'Todas as cores, configurações tipográficas e o logótipo personalizados serão substituídos pela identidade visual padrão da UniPresença.',
      showCancelButton: true,
      confirmButtonText: 'Sim, restaurar padrão',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#173B70',
      reverseButtons: true,
    });

    if (!confirm.isConfirmed) return;

    setResetting(true);
    setFeedback(null);
    try {
      const resetRes = await api.resetDocumentTheme();
      const normalized: DocumentTheme = { ...DEFAULT_DOCUMENT_THEME, ...resetRes };
      setSavedTheme(normalized);
      setDraft(normalized);
      setActiveDocumentTheme(normalized);
      setFeedback({
        type: 'success',
        text: 'Identidade visual restaurada para o padrão oficial da UniPresença.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Erro ao restaurar identidade visual padrão.',
      });
    } finally {
      setResetting(false);
    }
  };

  const handlePreviewPdf = async () => {
    if (invalidHexFields.length > 0) {
      setFeedback({
        type: 'error',
        text: 'Corrija os códigos HEX inválidos antes de gerar o PDF de pré-visualização.',
      });
      return;
    }

    if (draft.logoDataUrl) {
      await prepareLogoForPdf(draft.logoDataUrl);
    }

    exportInstitutionalPDF({
      documentType: 'RELATÓRIO OFICIAL',
      title: 'Relatório Académico de Assiduidade (Pré-visualização)',
      subtitle: 'Exemplo de aplicação da identidade visual institucional configurada',
      unit: 'COORDENAÇÃO ACADÉMICA',
      institution: user?.department?.institution || draft.institutionName,
      indicators: [
        { label: 'Listas Fechadas', value: '09' },
        { label: 'Assiduidade Média', value: '82%', tone: 'success' },
        { label: 'Âmbito do Relatório', value: 'TODAS AS TURMAS' },
      ],
      sectionTitle: 'Registo das sessões letivas (Exemplo)',
      headers: ['Código', 'Cadeira', 'Docente', 'Data da Aula', 'Presentes / Total', 'Taxa', 'Estado'],
      rows: [
        ['LIST-2026-0014', 'Algoritmos e Estruturas', 'Dr. Manuel Muntu', '04/12/2026', '28 / 30', '93%', 'PRESENTE'],
        ['LIST-2026-0013', 'Redes de Computadores', 'Dra. Ana Paula', '04/12/2026', '22 / 30', '73%', 'JUSTIFICADO'],
        ['LIST-2026-0012', 'Engenharia de Software', 'Prof. Carlos Silva', '03/12/2026', '26 / 30', '87%', 'PRESENTE'],
        ['LIST-2026-0011', 'Sistemas Operativos', 'Prof. João Pedro', '03/12/2026', '15 / 30', '50%', 'AUSENTE'],
      ],
      note: 'Documento de pré-visualização gerado a partir das definições atuais do editor.',
      fileName: 'Previsualizacao_Identidade_UniPresenca',
      orientation: 'landscape',
      themeOverride: draft,
      disableEmissionLog: true,
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4 animate-pulse">
        <div className="h-6 w-64 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-96 bg-slate-100 rounded-xl" />
          <div className="lg:col-span-5 h-96 bg-slate-100 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Module Header & Status Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900 font-['Poppins']">
              Identidade Visual dos Documentos
            </h3>
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                draft.isCustomized
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {draft.isCustomized ? 'Identidade visual personalizada' : 'Identidade visual padrão'}
            </span>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
              v{draft.version || 1}
            </span>
            {isDirty && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                Alterações não guardadas
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 max-w-2xl">
            Personalize a aparência dos documentos institucionais gerados pela UniPresença, utilizando as cores e o logótipo da sua instituição.
          </p>
        </div>

        {/* 3 Main Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePreviewPdf}
            disabled={invalidHexFields.length > 0}
            className="px-3.5 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <Eye className="w-3.5 h-3.5" />
            Pré-visualizar documento
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={resetting || saving}
            className="px-3.5 py-2 text-xs font-semibold bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-xl flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {resetting ? 'A restaurar...' : 'Restaurar padrão'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || invalidHexFields.length > 0}
            className="px-4 py-2 text-xs font-semibold bg-[#173B70] hover:bg-[#102B54] text-white rounded-xl shadow-sm flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'A guardar...' : 'Guardar alterações'}
          </button>
        </div>
      </div>

      {/* Feedback & Contrast Warnings */}
      {feedback && (
        <div
          className={`p-3 text-xs rounded-xl border flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {contrastWarnings.length > 0 && (
        <div className="p-3 text-xs bg-amber-50 text-amber-900 border border-amber-200 rounded-xl space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Alerta de Contraste (Legibilidade em A4)
          </div>
          <ul className="list-disc pl-5 text-[11px] space-y-0.5">
            {contrastWarnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Main Split: Left Editor + Right Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Editor Cards */}
        <div className="xl:col-span-7 space-y-4">
          {/* 1. Institutional Logo Card */}
          <section className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ImagePlus className="w-4 h-4 text-blue-600" />
                <h4 className="text-sm font-bold text-slate-900 font-['Poppins']">
                  1. Logótipo Institucional
                </h4>
              </div>
              <span className="text-[11px] text-slate-400">
                PNG, JPG, JPEG ou SVG • máx. {draft.logoMaxSizeKb} KB
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* Drag & Drop / Preview Box */}
              <div className="md:col-span-6">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    void handleLogoFile(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition ${
                    dragActive
                      ? 'border-blue-500 bg-blue-50/70'
                      : 'border-slate-200 hover:border-blue-400 bg-slate-50/50'
                  }`}
                >
                  {draft.logoDataUrl ? (
                    <div className="space-y-2.5">
                      <div
                        className="h-24 rounded-xl border border-slate-200 flex items-center justify-center p-2 mx-auto"
                        style={{
                          backgroundImage:
                            'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)',
                          backgroundSize: '14px 14px',
                          backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0px',
                        }}
                      >
                        <img
                          src={draft.logoDataUrl}
                          alt="Pré-visualização do logótipo"
                          className="max-h-20 max-w-full object-contain"
                        />
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-[11px] font-semibold text-blue-600 hover:underline">
                          Substituir logótipo
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateField('logoDataUrl', null);
                            updateField('logoMimeType', null);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="w-3 h-3" />
                          Remover
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="py-3 space-y-1.5">
                      <UploadCloud className="w-7 h-7 text-blue-500 mx-auto" />
                      <p className="text-xs font-semibold text-slate-700">
                        Arraste o logótipo para aqui ou clique para carregar
                      </p>
                      <p className="text-[11px] text-slate-400">
                        PNG, JPG ou SVG · Fundo transparente recomendado
                      </p>
                    </div>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/svg+xml,.svg"
                  className="hidden"
                  onChange={(e) => {
                    void handleLogoFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                {logoError && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1.5">{logoError}</p>
                )}
              </div>

              {/* Logo Configuration Controls */}
              <div className="md:col-span-6 space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Posição no Cabeçalho
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['left', 'center', 'right'] as LogoPosition[]).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => updateField('logoPosition', pos)}
                        className={`py-1.5 text-xs font-semibold rounded-lg border transition ${
                          draft.logoPosition === pos
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {pos === 'left' ? 'Esquerda' : pos === 'center' ? 'Centro' : 'Direita'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Tamanho do Logótipo
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['small', 'medium', 'large'] as LogoSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => updateField('logoSize', sz)}
                        className={`py-1.5 text-xs font-semibold rounded-lg border transition ${
                          draft.logoSize === sz
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {sz === 'small' ? 'Pequeno' : sz === 'medium' ? 'Médio' : 'Grande'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showLogoInHeader}
                      onChange={(e) => updateField('showLogoInHeader', e.target.checked)}
                      className="rounded text-blue-600 w-3.5 h-3.5"
                    />
                    <span>Exibir logótipo no cabeçalho</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showLogoInFooter}
                      onChange={(e) => updateField('showLogoInFooter', e.target.checked)}
                      className="rounded text-blue-600 w-3.5 h-3.5"
                    />
                    <span>Exibir logótipo discreto no rodapé</span>
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Limite máximo de ficheiro (KB)
                  </label>
                  <select
                    value={draft.logoMaxSizeKb}
                    onChange={(e) => updateField('logoMaxSizeKb', Number(e.target.value))}
                    className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value={512}>512 KB</option>
                    <option value={1024}>1024 KB (1 MB)</option>
                    <option value={2048}>2048 KB (2 MB)</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Institutional Color Palette */}
          <section className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-blue-600" />
                <h4 className="text-sm font-bold text-slate-900 font-['Poppins']">
                  2. Paleta Institucional de Cores
                </h4>
              </div>

              {/* Optional quick presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, ...preset.patch }))}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-semibold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-full transition"
                    title={`Aplicar sugestão ${preset.name}`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: preset.patch.primaryColor }}
                    />
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {PALETTE_FIELDS.map((field) => (
                <HexColorControl
                  key={field.key}
                  label={field.label}
                  hint={field.hint}
                  value={draft[field.key]}
                  onChange={(next) => {
                    updateField(field.key, next);
                    // Helpful sync if headerBg/tableHeader previously matched primaryColor
                    if (field.key === 'primaryColor' && isValidHexColor(next)) {
                      setDraft((prev) => ({
                        ...prev,
                        primaryColor: next,
                        headerBgColor:
                          prev.headerBgColor === prev.primaryColor ? next : prev.headerBgColor,
                        tableHeaderColor:
                          prev.tableHeaderColor === prev.primaryColor ? next : prev.tableHeaderColor,
                      }));
                    }
                  }}
                />
              ))}
            </div>
          </section>

          {/* 3. Header & Typography */}
          <section className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Type className="w-4 h-4 text-blue-600" />
              <h4 className="text-sm font-bold text-slate-900 font-['Poppins']">
                3. Cabeçalho e Tipografia
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <HexColorControl
                label="Fundo do Cabeçalho"
                value={draft.headerBgColor}
                onChange={(v) => updateField('headerBgColor', v)}
              />
              <HexColorControl
                label="Cor do Título"
                value={draft.headerTitleColor}
                onChange={(v) => updateField('headerTitleColor', v)}
              />
              <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                <label className="block text-[11px] font-semibold text-slate-800 mb-1.5">
                  Altura do Cabeçalho
                </label>
                <select
                  value={draft.headerHeight}
                  onChange={(e) => updateField('headerHeight', e.target.value as HeaderHeight)}
                  className="w-full p-2 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  <option value="compact">Compacto</option>
                  <option value="comfortable">Confortável (Padrão)</option>
                  <option value="spacious">Espaçoso</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Família Tipográfica
                </label>
                <select
                  value={draft.fontFamily}
                  onChange={(e) => updateField('fontFamily', e.target.value as PdfFontFamily)}
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="helvetica">Helvetica (Sans-serif)</option>
                  <option value="times">Times (Serifada)</option>
                  <option value="courier">Courier (Monospace)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Peso Títulos
                </label>
                <select
                  value={draft.fontWeight}
                  onChange={(e) => updateField('fontWeight', e.target.value as PdfFontWeight)}
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="bold">Negrito</option>
                  <option value="normal">Regular</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Título (pt)
                </label>
                <input
                  type="number"
                  min={14}
                  max={24}
                  value={draft.titleFontSize}
                  onChange={(e) => updateField('titleFontSize', Number(e.target.value))}
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Corpo (pt)
                </label>
                <input
                  type="number"
                  min={7}
                  max={11}
                  value={draft.bodyFontSize}
                  onChange={(e) => updateField('bodyFontSize', Number(e.target.value))}
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </section>

          {/* 4. Tables & Footer */}
          <section className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Table2 className="w-4 h-4 text-blue-600" />
              <h4 className="text-sm font-bold text-slate-900 font-['Poppins']">
                4. Tabelas e Rodapé
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <HexColorControl
                label="Texto do Cabeçalho da Tabela"
                value={draft.tableHeaderTextColor}
                onChange={(v) => updateField('tableHeaderTextColor', v)}
              />

              <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                <label className="block text-[11px] font-semibold text-slate-800 mb-1.5">
                  Espessura das Divisórias (mm)
                </label>
                <input
                  type="number"
                  step={0.1}
                  min={0.1}
                  max={0.8}
                  value={draft.tableBorderWidth}
                  onChange={(e) => updateField('tableBorderWidth', Number(e.target.value))}
                  className="w-full p-2 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>

              <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                <label className="block text-[11px] font-semibold text-slate-800 mb-1.5">
                  Espaçamento das Células (mm)
                </label>
                <input
                  type="number"
                  step={0.2}
                  min={1.8}
                  max={5.5}
                  value={draft.tableCellPadding}
                  onChange={(e) => updateField('tableCellPadding', Number(e.target.value))}
                  className="w-full p-2 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Texto Institucional do Rodapé
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={draft.footerCustomText}
                  onChange={(e) => updateField('footerCustomText', e.target.value)}
                  placeholder="DOCUMENTO INSTITUCIONAL"
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.showInstitutionInFooter}
                    onChange={(e) => updateField('showInstitutionInFooter', e.target.checked)}
                    className="rounded text-blue-600 w-3.5 h-3.5"
                  />
                  <span>Exibir nome da instituição no rodapé</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.showPageNumbers}
                    onChange={(e) => updateField('showPageNumbers', e.target.checked)}
                    className="rounded text-blue-600 w-3.5 h-3.5"
                  />
                  <span>Numeração automática de páginas</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.showEmissionDate}
                    onChange={(e) => updateField('showEmissionDate', e.target.checked)}
                    className="rounded text-blue-600 w-3.5 h-3.5"
                  />
                  <span>Exibir data de emissão</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.showPlatformBrand}
                    onChange={(e) => updateField('showPlatformBrand', e.target.checked)}
                    className="rounded text-blue-600 w-3.5 h-3.5"
                  />
                  <span>Identificação da plataforma UniPresença</span>
                </label>
              </div>
            </div>
          </section>

          {/* 5. Version Traceability Log */}
          <section className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
            <button
              type="button"
              onClick={() => setShowEmissions((v) => !v)}
              className="w-full flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-slate-500" />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">
                    Rastreabilidade de Versões de Identidade Emitidas
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Registo imutável da versão visual aplicada em cada PDF gerado pela instituição
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-blue-600">
                {showEmissions ? 'Ocultar' : `Ver (${emissions.length})`}
              </span>
            </button>

            {showEmissions && (
              <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 max-h-56 overflow-y-auto">
                {emissions.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-3">
                    Nenhum documento emitido após a ativação do registo de versões.
                  </p>
                ) : (
                  emissions.map((em) => (
                    <div
                      key={em.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">{em.title}</p>
                        <p className="text-[10px] text-slate-500">
                          {em.documentType} • {em.issuedBy?.name || 'Sistema'} •{' '}
                          {new Date(em.issuedAt).toLocaleString('pt-PT')}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full bg-blue-50 text-blue-700 border border-blue-100 flex-shrink-0">
                        Tema v{em.themeVersion}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN: Sticky Real-Time Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-4 bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Layout className="w-4 h-4 text-blue-600" />
              <h4 className="text-sm font-bold text-slate-900 font-['Poppins']">
                Pré-visualização do Documento
              </h4>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Sparkles className="w-3 h-3" />
              Tempo Real
            </span>
          </div>

          <DocumentThemePreview
            theme={draft}
            institutionName={user?.department?.institution || draft.institutionName}
            departmentName={user?.department?.name || draft.departmentName}
          />
        </div>
      </div>
    </div>
  );
};
