import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => (
  <div className={`animate-pulse bg-slate-200/80 rounded-lg ${className}`} />
);

export const ListItemsSkeleton: React.FC<{ rows?: number }> = ({ rows = 6 }) => (
  <div className="space-y-2 py-1">
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/40 flex items-center justify-between gap-2"
      >
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-4 w-16 rounded-md" />
            <Skeleton className="h-4 w-14 rounded-full" />
          </div>
          <Skeleton className="h-3.5 w-3/4" />
        </div>
        <Skeleton className="h-7 w-16 rounded-lg flex-shrink-0" />
      </div>
    ))}
  </div>
);

export const TableRowsSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 6,
  cols = 6,
}) => (
  <>
    {Array.from({ length: rows }).map((_, rIdx) => (
      <tr key={rIdx} className="border-b border-slate-100 last:border-0">
        {Array.from({ length: cols }).map((__, cIdx) => (
          <td key={cIdx} className="py-3 px-4">
            {cIdx === 0 ? (
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-2.5 w-40 opacity-70" />
              </div>
            ) : cIdx === cols - 1 ? (
              <div className="flex justify-end">
                <Skeleton className="h-7 w-16 rounded-lg" />
              </div>
            ) : (
              <Skeleton className="h-3.5 w-20" />
            )}
          </td>
        ))}
      </tr>
    ))}
  </>
);

export const MobileCardsSkeleton: React.FC<{ cards?: number }> = ({ cards = 4 }) => (
  <div className="space-y-2.5 p-3">
    {Array.from({ length: cards }).map((_, i) => (
      <div
        key={i}
        className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full flex-shrink-0" />
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 w-20" />
        </div>
        <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
          <Skeleton className="h-8 w-20 rounded-xl" />
          <Skeleton className="h-8 w-16 rounded-xl" />
        </div>
      </div>
    ))}
  </div>
);

export const LiveAttendanceMonitorSkeleton: React.FC<{
  compactHeader?: boolean;
  fillHeight?: boolean;
}> = ({ compactHeader = false, fillHeight = false }) => (
  <div className={fillHeight ? 'h-full flex flex-col gap-4' : 'space-y-4'}>
    {/* Top Header Banner Skeleton */}
    <div
      className={`bg-white rounded-2xl border border-slate-100 shadow-sm ${
        compactHeader ? 'p-4' : 'p-5 sm:p-6'
      } ${fillHeight ? 'flex-shrink-0' : ''}`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
            {compactHeader && <Skeleton className="h-4 w-28" />}
          </div>
          <Skeleton className="h-6 w-2/3 max-w-md" />
          {!compactHeader && <Skeleton className="h-3 w-72" />}
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <Skeleton className="h-8 w-20 rounded-xl" />
          <Skeleton className="h-8 w-16 rounded-xl" />
          <Skeleton className="h-8 w-16 rounded-xl" />
          <Skeleton className="h-8 w-28 rounded-xl" />
        </div>
      </div>

      {!compactHeader && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 mt-4 border-t border-slate-100">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      )}
    </div>

    {/* Student List Table Card Skeleton */}
    <div
      className={`bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden ${
        fillHeight ? 'flex-1 min-h-0 flex flex-col' : ''
      }`}
    >
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-shrink-0">
        <Skeleton className="h-8 w-full max-w-sm rounded-xl" />
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-7 w-16 rounded-lg" />
          <Skeleton className="h-7 w-20 rounded-lg" />
          <Skeleton className="h-7 w-20 rounded-lg" />
          <Skeleton className="h-7 w-24 rounded-lg" />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="hidden md:block">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <th key={i} className="py-3 px-4">
                    <Skeleton className="h-3 w-16" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <TableRowsSkeleton rows={6} cols={7} />
            </tbody>
          </table>
        </div>
        <div className="md:hidden">
          <MobileCardsSkeleton cards={3} />
        </div>
      </div>
    </div>
  </div>
);

export const StudentAttendanceSkeleton: React.FC = () => (
  <div className="space-y-6 max-w-5xl mx-auto">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-3.5 w-80" />
      </div>
      <Skeleton className="h-9 w-40 rounded-xl" />
    </div>

    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-44 rounded-full" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <Skeleton className="h-6 w-72" />
      <Skeleton className="h-10 w-full rounded-xl" />
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-16" />
        </div>
      ))}
    </div>

    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-52" />
        <div className="flex gap-1.5">
          <Skeleton className="h-7 w-14 rounded-lg" />
          <Skeleton className="h-7 w-16 rounded-lg" />
          <Skeleton className="h-7 w-14 rounded-lg" />
        </div>
      </div>
      <div className="hidden md:block">
        <table className="w-full text-left text-xs">
          <tbody>
            <TableRowsSkeleton rows={5} cols={5} />
          </tbody>
        </table>
      </div>
      <div className="md:hidden">
        <MobileCardsSkeleton cards={3} />
      </div>
    </div>
  </div>
);

export const AppShellSkeleton: React.FC = () => (
  <div className="h-[100dvh] flex overflow-hidden bg-[#F8F8FC] font-['Inter']">
    <div className="hidden lg:flex w-64 bg-[#211E46] p-4 flex-col gap-2.5 flex-shrink-0">
      <div className="h-10 w-36 rounded-xl bg-white/10 animate-pulse mb-3" />
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="h-10 w-full rounded-xl bg-white/10 animate-pulse" />
      ))}
    </div>

    <div className="flex-1 flex flex-col min-w-0">
      <div className="h-16 bg-white border-b border-[#ECECF2] px-4 sm:px-6 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <Skeleton className="w-9 h-9 rounded-xl" />
          <Skeleton className="h-5 w-36" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="w-9 h-9 rounded-xl" />
          <Skeleton className="w-28 h-9 rounded-2xl hidden sm:block" />
        </div>
      </div>

      <main className="flex-1 min-h-0 overflow-hidden p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="h-40 rounded-3xl bg-[#211E46]/15 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-[#ECECF2] space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
            </div>
          ))}
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[#ECECF2] space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </main>
    </div>
  </div>
);
