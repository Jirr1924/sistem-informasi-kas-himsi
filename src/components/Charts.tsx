import React, { useState } from 'react';
import { formatRupiah, formatRupiahCompact, getShortMonthLabel } from '../utils/format';

export interface MonthlyCashPoint {
  monthKey: string; // YYYY-MM
  masuk: number;
  keluar: number;
}

export function MonthlyCashBarChart({ data }: { data: MonthlyCashPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-400">
        Belum ada data transaksi bulanan pada periode ini.
      </div>
    );
  }

  const maxVal = Math.max(
    ...data.flatMap((d) => [d.masuk, d.keluar]),
    500_000
  );
  // Bulatkan ke atas agar sumbu Y rapi
  const step = maxVal > 4_000_000 ? 1_500_000 : maxVal > 2_000_000 ? 1_000_000 : 500_000;
  const ceiling = Math.ceil(maxVal / step) * step;
  const ticks = [0, ceiling * 0.33, ceiling * 0.66, ceiling];

  return (
    <div className="w-full">
      <div className="flex items-center justify-end gap-5 mb-4 text-xs font-medium text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-blue-600 inline-block" />
          <span>Kas Masuk</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-sky-300 dark:bg-sky-400 inline-block" />
          <span>Kas Keluar</span>
        </div>
      </div>

      <div className="relative h-56 flex">
        {/* Sumbu Y */}
        <div className="flex flex-col justify-between pr-3 pb-7 text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-400 text-right w-16 shrink-0">
          {[...ticks].reverse().map((val, idx) => (
            <span key={idx}>{formatRupiahCompact(Math.round(val)).replace('Rp ', '')}</span>
          ))}
        </div>

        {/* Area Batang */}
        <div className="flex-1 relative flex flex-col">
          {/* Garis grid horizontal */}
          <div className="absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between pointer-events-none">
            {ticks.map((_, i) => (
              <div
                key={i}
                className="border-b border-dashed border-slate-200/80 dark:border-slate-700/70 w-full"
              />
            ))}
          </div>

          <div className="flex-1 flex items-end justify-around gap-2 sm:gap-4 pb-7 relative z-10 px-2">
            {data.map((point, idx) => {
              const masukPct = Math.max(4, (point.masuk / ceiling) * 100);
              const keluarPct = Math.max(4, (point.keluar / ceiling) * 100);
              const isHovered = hoveredIdx === idx;

              return (
                <div
                  key={point.monthKey}
                  className="relative flex-1 max-w-[74px] h-full flex flex-col justify-end items-center group"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {/* Tooltip saat hover */}
                  {isHovered && (
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-20 bg-slate-900 dark:bg-slate-800 border border-slate-700/60 text-white rounded-xl px-3 py-2 text-xs shadow-xl whitespace-nowrap pointer-events-none">
                      <div className="font-semibold text-blue-200 mb-1">
                        {getShortMonthLabel(point.monthKey)}
                      </div>
                      <div className="flex items-center justify-between gap-3 font-mono tabular-nums">
                        <span className="text-slate-300">Masuk:</span>
                        <span className="font-semibold text-white">
                          {formatRupiah(point.masuk)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 font-mono tabular-nums">
                        <span className="text-slate-300">Keluar:</span>
                        <span className="font-semibold text-sky-300">
                          {formatRupiah(point.keluar)}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="w-full h-full flex items-end justify-center gap-1.5 sm:gap-2">
                    {/* Batang Kas Masuk */}
                    <div
                      className="w-4 sm:w-5 rounded-t-xl transition-all duration-200 bg-gradient-to-t from-blue-600 to-blue-400 shadow-sm group-hover:from-blue-700 group-hover:to-blue-500"
                      style={{
                        height: `${point.masuk === 0 ? 3 : masukPct}%`,
                        opacity: point.masuk === 0 ? 0.25 : 1,
                      }}
                    />
                    {/* Batang Kas Keluar */}
                    <div
                      className="w-4 sm:w-5 rounded-t-xl transition-all duration-200 bg-gradient-to-t from-sky-400 to-cyan-200 shadow-sm group-hover:from-sky-500 group-hover:to-cyan-300"
                      style={{
                        height: `${point.keluar === 0 ? 3 : keluarPct}%`,
                        opacity: point.keluar === 0 ? 0.25 : 1,
                      }}
                    />
                  </div>

                  <span className="absolute bottom-0 translate-y-6 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {getShortMonthLabel(point.monthKey)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export interface AllocationSlice {
  label: string;
  amount: number;
  color: string;
}

export function AllocationDonutChart({ slices }: { slices: AllocationSlice[] }) {
  const total = slices.reduce((sum, s) => sum + s.amount, 0);

  if (total === 0 || slices.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
        Belum ada pengeluaran tercatat untuk grafik alokasi.
      </div>
    );
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4 py-2 w-full">
      <div className="relative w-32 h-32 xl:w-36 xl:h-36 shrink-0">
        <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="transparent"
            className="stroke-blue-50 dark:stroke-slate-800"
            strokeWidth="24"
          />
          {slices.map((slice, idx) => {
            const pct = slice.amount / total;
            const dashArray = `${pct * circumference} ${circumference}`;
            const dashOffset = -cumulativePercent * circumference;
            cumulativePercent += pct;

            return (
              <circle
                key={idx}
                cx="80"
                cy="80"
                r={radius}
                fill="transparent"
                stroke={slice.color}
                strokeWidth="24"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-400">Total Keluar</span>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 font-mono tabular-nums mt-0.5">
            {formatRupiahCompact(total)}
          </span>
        </div>
      </div>

      <div className="flex-1 min-w-0 w-full space-y-2.5">
        {slices.map((slice, idx) => {
          const pct = Math.round((slice.amount / total) * 100);
          return (
            <div key={idx} className="flex items-start justify-between gap-2.5 text-xs sm:text-sm min-w-0">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <span
                  className="w-3 h-3 rounded-full shrink-0 mt-1"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="text-slate-700 dark:text-slate-200 font-medium leading-snug whitespace-normal break-words">
                  {slice.label}
                </span>
              </div>
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0 mt-0.5">
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
