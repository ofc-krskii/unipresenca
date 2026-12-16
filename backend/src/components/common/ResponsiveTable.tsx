import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Inbox,
  RefreshCw,
} from 'lucide-react';
import { MobileCardsSkeleton, TableRowsSkeleton } from './Skeleton';

export interface ResponsiveTableColumn<T> {
  key: string;
  header: React.ReactNode;
  align?: 'left' | 'center' | 'right';
  headerClassName?: string;
  cellClassName?: string;
  /** Render cell content on Desktop table (and default on Mobile if mobileRender omitted) */
  render: (item: T) => React.ReactNode;
  /** Label shown in mobile card field list */
  mobileLabel?: string;
  /** Optional custom renderer on mobile card */
  mobileRender?: (item: T) => React.ReactNode;
  /**
   * Controls placement on Mobile cards:
   * - 'title': Primary bold title at top-left of card
   * - 'subtitle': Secondary text directly below card title
   * - 'badge': Status badge pinned top-right of card
   * - 'actions': Footer action buttons row
   * - 'field' (default): Regular vertical/grid field inside card body
   */
  mobileRole?: 'title' | 'subtitle' | 'badge' | 'actions' | 'field';
  /**
   * Mobile visibility priority for 'field' columns:
   * - 'primary' (default): Always visible in card body
   * - 'secondary': Placed inside collapsible "Mais detalhes" section
   * - 'hidden': Omitted on mobile cards
   */
  priority?: 'primary' | 'secondary' | 'hidden';
}

export interface ResponsiveTableProps<T> {
  data: T[];
  columns: ResponsiveTableColumn<T>[];
  keyExtractor: (item: T, index: number) => string;

  /** Toolbar & Filtering */
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerActions?: React.ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  /** Used when searchValue/onSearchChange are uncontrolled */
  searchPredicate?: (item: T, query: string) => boolean;
  /** Filter pills/selects/controls: rendered inline on md+ and collapsible on mobile */
  filtersContent?: React.ReactNode;
  activeFilterCount?: number;

  /** Pagination */
  enablePagination?: boolean;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  itemLabelSingular?: string;
  itemLabelPlural?: string;

  /** States */
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyIcon?: React.ReactNode;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyAction?: React.ReactNode;

  /** Layout & Scroll */
  fillHeight?: boolean;
  maxBodyHeightClass?: string;
  stickyHeader?: boolean;
  className?: string;
  onRowClick?: (item: T) => void;
  rowClassName?: (item: T) => string;
  /** Optional custom mobile card title/subtitle builder when not purely derived from a single column */
  mobileCardHeader?: (item: T) => {
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    badge?: React.ReactNode;
  };
  /** Optional custom footer action renderer for mobile card */
  mobileCardActions?: (item: T) => React.ReactNode;
}

export function ResponsiveTable<T>({
  data,
  columns,
  keyExtractor,
  title,
  subtitle,
  headerActions,
  searchable = false,
  searchPlaceholder = 'Pesquisar registos...',
  searchValue,
  onSearchChange,
  searchPredicate,
  filtersContent,
  activeFilterCount = 0,
  enablePagination = true,
  defaultPageSize = 10,
  pageSizeOptions = [5, 10, 20, 50],
  itemLabelSingular = 'registo',
  itemLabelPlural = 'registos',
  loading = false,
  error = null,
  onRetry,
  emptyIcon,
  emptyTitle = 'Nenhum registo encontrado',
  emptyMessage = 'Não existem dados que correspondam aos critérios atuais.',
  emptyAction,
  fillHeight = false,
  maxBodyHeightClass,
  stickyHeader = false,
  className = '',
  onRowClick,
  rowClassName,
  mobileCardHeader,
  mobileCardActions,
}: ResponsiveTableProps<T>) {
  const [internalSearch, setInternalSearch] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const isControlledSearch = searchValue !== undefined;
  const effectiveSearch = isControlledSearch ? searchValue : internalSearch;

  const handleSearchUpdate = (val: string) => {
    if (onSearchChange) {
      onSearchChange(val);
    } else {
      setInternalSearch(val);
    }
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    if (!effectiveSearch.trim() || !searchPredicate || isControlledSearch) {
      return data;
    }
    const q = effectiveSearch.trim().toLowerCase();
    return data.filter((item) => searchPredicate(item, q));
  }, [data, effectiveSearch, searchPredicate, isControlledSearch]);

  const totalItems = filteredData.length;
  const totalPages = enablePagination ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // Reset to page 1 when upstream controlled filter/search changes length significantly
  useEffect(() => {
    setCurrentPage(1);
  }, [effectiveSearch]);

  const visibleData = useMemo(() => {
    if (!enablePagination) return filteredData;
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, enablePagination, currentPage, pageSize]);

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = enablePagination ? Math.min(currentPage * pageSize, totalItems) : totalItems;

  const toggleCardExpanded = (rowKey: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedCards((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }));
  };

  // Column role grouping for automatic mobile cards
  const titleCol = columns.find((c) => c.mobileRole === 'title');
  const subtitleCol = columns.find((c) => c.mobileRole === 'subtitle');
  const badgeCol = columns.find((c) => c.mobileRole === 'badge');
  const actionsCol = columns.find((c) => c.mobileRole === 'actions');

  const fieldColumns = columns.filter(
    (c) =>
      c.priority !== 'hidden' &&
      (!c.mobileRole || c.mobileRole === 'field'),
  );
  const primaryFields = fieldColumns.filter((c) => c.priority !== 'secondary');
  const secondaryFields = fieldColumns.filter((c) => c.priority === 'secondary');

  const alignClass = (align?: 'left' | 'center' | 'right') => {
    if (align === 'center') return 'text-center';
    if (align === 'right') return 'text-right';
    return 'text-left';
  };

  const hasToolbar = Boolean(title || subtitle || headerActions || searchable || filtersContent);

  return (
    <div
      className={`bg-white rounded-2xl border border-[#ECECF2] shadow-[0_6px_24px_-6px_rgba(33,30,70,0.06)] overflow-hidden ${
        fillHeight ? 'flex flex-col flex-1 min-h-0' : ''
      } ${className}`}
    >
      {/* Header + Search + Filters Toolbar */}
      {hasToolbar && (
        <div className="p-3.5 sm:p-4 border-b border-[#ECECF2] space-y-3 flex-shrink-0">
          {(title || subtitle || headerActions) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0">
                {title && (
                  <div className="font-bold text-sm text-[#24243A] font-['Poppins'] flex items-center gap-2 flex-wrap">
                    {title}
                    {!loading && (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F8F8FC] text-[#85869A] border border-[#ECECF2]">
                        {totalItems} {totalItems === 1 ? itemLabelSingular : itemLabelPlural}
                      </span>
                    )}
                  </div>
                )}
                {subtitle && (
                  <p className="text-[11px] text-[#85869A] mt-0.5">{subtitle}</p>
                )}
              </div>
              {headerActions && (
                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  {headerActions}
                </div>
              )}
            </div>
          )}

          {(searchable || filtersContent) && (
            <div className="space-y-2.5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                {searchable && (
                  <div className="relative w-full md:max-w-sm">
                    <Search className="w-4 h-4 text-[#85869A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={effectiveSearch}
                      onChange={(e) => handleSearchUpdate(e.target.value)}
                      placeholder={searchPlaceholder}
                      aria-label={searchPlaceholder}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F8FC] border border-[#ECECF2] rounded-xl text-[#24243A] placeholder:text-[#85869A]/75 focus:outline-none focus:ring-2 focus:ring-[#51427F]/20 focus:border-[#51427F] transition"
                    />
                  </div>
                )}

                {filtersContent && (
                  <>
                    {/* Mobile collapsible filter trigger */}
                    <div className="flex md:hidden items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setMobileFiltersOpen((v) => !v)}
                        aria-expanded={mobileFiltersOpen}
                        className="w-full py-2 px-3 rounded-xl border border-[#ECECF2] bg-[#F8F8FC] hover:bg-[#F3F2FA] text-xs font-semibold text-[#24243A] flex items-center justify-between transition min-h-[36px]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[#51427F]" />
                          <span>Filtros</span>
                          {activeFilterCount > 0 && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#51427F] text-white">
                              {activeFilterCount}
                            </span>
                          )}
                        </span>
                        {mobileFiltersOpen ? (
                          <ChevronUp className="w-4 h-4 text-[#85869A]" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#85869A]" />
                        )}
                      </button>
                    </div>

                    {/* Desktop inline filters */}
                    <div className="hidden md:flex flex-wrap items-center gap-2">
                      {filtersContent}
                    </div>
                  </>
                )}
              </div>

              {/* Mobile expandable filters container */}
              {filtersContent && mobileFiltersOpen && (
                <div className="md:hidden p-3 rounded-xl bg-[#F8F8FC] border border-[#ECECF2] flex flex-col gap-2 animate-in fade-in duration-150">
                  {filtersContent}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Body: Loading / Error / Empty / Data */}
      {loading ? (
        <div className={fillHeight ? 'flex-1 min-h-0 overflow-hidden' : ''}>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <tbody>
                <TableRowsSkeleton rows={5} cols={Math.min(columns.length, 7)} />
              </tbody>
            </table>
          </div>
          <div className="md:hidden">
            <MobileCardsSkeleton cards={4} />
          </div>
        </div>
      ) : error ? (
        <div className="p-8 text-center space-y-3 flex-1 flex flex-col items-center justify-center">
          <div className="w-11 h-11 rounded-2xl bg-[#C51B83]/10 text-[#C51B83] flex items-center justify-center border border-[#C51B83]/20">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h4 className="text-xs font-bold text-[#24243A] font-['Poppins']">
              Erro ao carregar dados
            </h4>
            <p className="text-xs text-[#85869A]">{error}</p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-3.5 py-2 rounded-xl bg-[#211E46] hover:bg-[#292747] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition min-h-[36px]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tentar novamente</span>
            </button>
          )}
        </div>
      ) : totalItems === 0 ? (
        <div className="p-8 sm:p-10 text-center space-y-2.5 flex-1 flex flex-col items-center justify-center">
          <div className="w-11 h-11 rounded-2xl bg-[#F8F8FC] text-[#85869A] flex items-center justify-center border border-[#ECECF2]">
            {emptyIcon || <Inbox className="w-5 h-5" />}
          </div>
          <div className="space-y-1 max-w-sm">
            <h4 className="text-xs sm:text-sm font-bold text-[#24243A] font-['Poppins']">
              {emptyTitle}
            </h4>
            <p className="text-xs text-[#85869A]">{emptyMessage}</p>
          </div>
          {emptyAction && <div className="pt-1">{emptyAction}</div>}
        </div>
      ) : (
        <>
          {/* DESKTOP (>= 768px): Traditional Structured Table */}
          <div
            className={`hidden md:block overflow-x-auto ${
              fillHeight
                ? 'flex-1 min-h-0 overflow-y-auto'
                : maxBodyHeightClass
                ? `${maxBodyHeightClass} overflow-y-auto`
                : ''
            }`}
          >
            <table className="w-full text-left text-xs border-collapse">
              <thead
                className={`bg-[#F8F8FC] text-[#85869A] uppercase tracking-wider font-semibold border-b border-[#ECECF2] ${
                  stickyHeader || fillHeight || maxBodyHeightClass ? 'sticky top-0 z-10' : ''
                }`}
              >
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={`py-3 px-4 ${alignClass(col.align)} ${col.headerClassName || ''}`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECF2]">
                {visibleData.map((item, idx) => {
                  const rowKey = keyExtractor(item, idx);
                  return (
                    <tr
                      key={rowKey}
                      onClick={onRowClick ? () => onRowClick(item) : undefined}
                      className={`hover:bg-[#F8F8FC]/80 transition ${
                        onRowClick ? 'cursor-pointer' : ''
                      } ${rowClassName ? rowClassName(item) : ''}`}
                    >
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={`py-3 px-4 ${alignClass(col.align)} ${col.cellClassName || ''}`}
                        >
                          {col.render(item)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* MOBILE (< 768px): Responsive Cards (Zero Horizontal Scroll) */}
          <div
            className={`md:hidden p-3 space-y-2.5 bg-[#F8F8FC] overflow-x-hidden ${
              fillHeight
                ? 'flex-1 min-h-0 overflow-y-auto'
                : maxBodyHeightClass
                ? `${maxBodyHeightClass} overflow-y-auto`
                : ''
            }`}
          >
            {visibleData.map((item, idx) => {
              const rowKey = keyExtractor(item, idx);
              const isExpanded = Boolean(expandedCards[rowKey]);
              const headerData = mobileCardHeader ? mobileCardHeader(item) : null;

              const resolvedTitle = headerData
                ? headerData.title
                : titleCol
                ? titleCol.mobileRender
                  ? titleCol.mobileRender(item)
                  : titleCol.render(item)
                : null;

              const resolvedSubtitle = headerData
                ? headerData.subtitle
                : subtitleCol
                ? subtitleCol.mobileRender
                  ? subtitleCol.mobileRender(item)
                  : subtitleCol.render(item)
                : null;

              const resolvedBadge = headerData
                ? headerData.badge
                : badgeCol
                ? badgeCol.mobileRender
                  ? badgeCol.mobileRender(item)
                  : badgeCol.render(item)
                : null;

              const resolvedActions = mobileCardActions
                ? mobileCardActions(item)
                : actionsCol
                ? actionsCol.mobileRender
                  ? actionsCol.mobileRender(item)
                  : actionsCol.render(item)
                : null;

              return (
                <div
                  key={rowKey}
                  onClick={onRowClick ? () => onRowClick(item) : undefined}
                  className={`rounded-2xl border border-[#ECECF2] bg-white p-3.5 shadow-[0_4px_16px_-4px_rgba(33,30,70,0.06)] space-y-2.5 transition ${
                    onRowClick ? 'cursor-pointer active:scale-[0.995]' : ''
                  } ${rowClassName ? rowClassName(item) : ''}`}
                >
                  {/* Card Top Header */}
                  {(resolvedTitle || resolvedSubtitle || resolvedBadge) && (
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        {resolvedTitle && (
                          <div className="text-xs font-bold text-[#24243A] break-words leading-snug">
                            {resolvedTitle}
                          </div>
                        )}
                        {resolvedSubtitle && (
                          <div className="text-[11px] text-[#85869A] break-words">
                            {resolvedSubtitle}
                          </div>
                        )}
                      </div>
                      {resolvedBadge && <div className="flex-shrink-0">{resolvedBadge}</div>}
                    </div>
                  )}

                  {/* Primary Fields (Stacked vertically cleanly) */}
                  {primaryFields.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-[#ECECF2]">
                      {primaryFields.map((col) => (
                        <div
                          key={col.key}
                          className="flex items-start justify-between gap-3 text-xs leading-snug"
                        >
                          <span className="text-[11px] font-medium text-[#85869A] flex-shrink-0">
                            {col.mobileLabel || col.header}
                          </span>
                          <div className="text-right text-[#24243A] font-medium min-w-0 break-words">
                            {col.mobileRender ? col.mobileRender(item) : col.render(item)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Expandable Secondary Fields */}
                  {secondaryFields.length > 0 && (
                    <div className="pt-0.5">
                      <button
                        type="button"
                        onClick={(e) => toggleCardExpanded(rowKey, e)}
                        aria-expanded={isExpanded}
                        className="w-full py-1.5 px-2.5 rounded-xl bg-[#F8F8FC] hover:bg-[#F3F2FA] text-[11px] font-semibold text-[#51427F] flex items-center justify-between transition min-h-[32px]"
                      >
                        <span>{isExpanded ? 'Ocultar detalhes' : 'Mais detalhes'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="mt-2 p-2.5 rounded-xl bg-[#F8F8FC] border border-[#ECECF2] space-y-1.5 animate-in fade-in duration-150">
                          {secondaryFields.map((col) => (
                            <div
                              key={col.key}
                              className="flex items-start justify-between gap-3 text-[11px]"
                            >
                              <span className="font-medium text-[#85869A] flex-shrink-0">
                                {col.mobileLabel || col.header}
                              </span>
                              <div className="text-right text-[#24243A] min-w-0 break-words">
                                {col.mobileRender ? col.mobileRender(item) : col.render(item)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions Strip */}
                  {resolvedActions && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="pt-2 border-t border-[#ECECF2] flex flex-wrap items-center justify-end gap-2"
                    >
                      {resolvedActions}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Compact Pagination & Page Size Footer */}
      {enablePagination && !loading && !error && totalItems > 0 && (
        <div className="px-3.5 py-2.5 border-t border-[#ECECF2] bg-[#F8F8FC]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#85869A] flex-shrink-0">
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2">
            <span>
              A mostrar <strong className="text-[#24243A]">{startItem}–{endItem}</strong> de{' '}
              <strong className="text-[#24243A]">{totalItems}</strong>{' '}
              {totalItems === 1 ? itemLabelSingular : itemLabelPlural}
            </span>

            <label className="inline-flex items-center gap-1.5">
              <span>Por pág.:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                aria-label="Registos por página"
                className="px-2 py-1 rounded-lg bg-white border border-[#ECECF2] text-[#24243A] font-semibold focus:outline-none focus:ring-2 focus:ring-[#51427F]/20"
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Página anterior"
                className="px-2.5 py-1.5 rounded-lg border border-[#ECECF2] bg-white hover:bg-[#F3F2FA] text-[#24243A] font-semibold disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 transition min-h-[32px]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Anterior</span>
              </button>

              <span className="px-2.5 py-1 font-semibold text-[#24243A]">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Próxima página"
                className="px-2.5 py-1.5 rounded-lg border border-[#ECECF2] bg-white hover:bg-[#F3F2FA] text-[#24243A] font-semibold disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 transition min-h-[32px]"
              >
                <span className="hidden sm:inline">Seguinte</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
