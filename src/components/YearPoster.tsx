import React, { useMemo } from 'react';
import {
  CycleDefinition,
  DaySchedule,
  PeriodSchedule,
  ToolMode,
} from '../types/calendar';
import {
  formatDateStr,
  formatKoreanDateShort,
  getCycleColor,
  parseDateStr,
} from '../utils/dateUtils';
import { MonthCard } from './MonthCard';

interface YearPosterProps {
  year: number;
  yearMemo: string;
  onYearMemoChange: (memo: string) => void;
  toolMode: ToolMode;
  paintUnit: 'week' | 'day';
  classDays: number[];
  cycles: CycleDefinition[];
  activeCycleId: string;
  onSelectCycleFromLegend: (cycleId: string) => void;
  dateCycleMap: Record<string, string>;
  daySchedules: Record<string, DaySchedule>;
  periods: PeriodSchedule[];
  selectedDate: string | null;
  rangeAnchor: string | null;
  hoverDate: string | null;
  isDraggingPaint: boolean;
  onCellMouseDown: (dateStr: string, e: React.MouseEvent) => void;
  onCellMouseEnter: (dateStr: string) => void;
  onWeekRowMouseDown: (weekAnyDateStr: string, e: React.MouseEvent) => void;
  onWeekRowMouseEnter: (weekAnyDateStr: string) => void;
}

export const YearPoster: React.FC<YearPosterProps> = ({
  year,
  yearMemo,
  onYearMemoChange,
  toolMode,
  paintUnit,
  classDays,
  cycles,
  activeCycleId,
  onSelectCycleFromLegend,
  dateCycleMap,
  daySchedules,
  periods,
  selectedDate,
  rangeAnchor,
  hoverDate,
  isDraggingPaint,
  onCellMouseDown,
  onCellMouseEnter,
  onWeekRowMouseDown,
  onWeekRowMouseEnter,
}) => {
  // Compute date ranges & counts per cycle for the legend strip
  const cycleStats = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const [dateStr, cycleId] of Object.entries(dateCycleMap)) {
      if (!dateStr.startsWith(`${year}-`)) continue;
      if (!map[cycleId]) map[cycleId] = [];
      map[cycleId].push(dateStr);
    }
    return cycles.map((cycle) => {
      const dates = (map[cycle.id] ?? []).sort();
      const weekSet = new Set<string>();
      for (const ds of dates) {
        const d = parseDateStr(ds);
        const sun = new Date(d);
        sun.setDate(d.getDate() - d.getDay());
        weekSet.add(formatDateStr(sun));
      }
      return {
        cycle,
        dayCount: dates.length,
        weekCount: weekSet.size,
        firstDate: dates[0] ?? null,
        lastDate: dates[dates.length - 1] ?? null,
      };
    });
  }, [cycles, dateCycleMap, year]);

  const totalMarkedDays = useMemo(
    () =>
      Object.keys(dateCycleMap).filter((ds) => ds.startsWith(`${year}-`)).length,
    [dateCycleMap, year]
  );

  const totalDayNotes = useMemo(
    () =>
      Object.keys(daySchedules).filter((ds) => ds.startsWith(`${year}-`)).length,
    [daySchedules, year]
  );

  const yearPeriodsCount = useMemo(
    () =>
      periods.filter(
        (p) =>
          p.startDate.startsWith(`${year}-`) || p.endDate.startsWith(`${year}-`)
      ).length,
    [periods, year]
  );

  return (
    <div className="print-poster relative overflow-hidden bg-white border border-slate-200 rounded-2xl shadow-xs px-5 sm:px-8 lg:px-10 pt-10 pb-8 print:px-7 print:pt-11 print:pb-8 flex-1 min-w-0">
      {/* Poster Background Image */}
      <img
        src="/assets/aistudio/image_7bb96e9c.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 w-full h-full object-fill z-0"
      />

      <div className="relative z-10 flex flex-col">
        {/* Poster Top Header: Giant Year + Interactive "memo." */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end pb-5 mb-5 border-b border-slate-200/90 print:block print:pb-2.5 print:mb-3 print:border-slate-300">
          <div className="md:col-span-5 flex flex-col">
            <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-blue-700 leading-none tabular-nums print:text-[42px]">
              {year}
            </h1>
          <div className="no-print mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
            <span className="whitespace-nowrap">{cycles.length}개 회차</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">수업 표시 {totalMarkedDays}일</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">기간 일정 {yearPeriodsCount}건</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">날짜 메모 {totalDayNotes}건</span>
          </div>
        </div>

        {/* Editable "memo." area inspired directly by the wall calendar photo */}
        <div className="no-print md:col-span-7 flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <span className="font-display text-sm font-bold text-slate-800 tracking-tight">
              memo.
            </span>
          </div>
          <input
            type="text"
            value={yearMemo}
            onChange={(e) => onYearMemoChange(e.target.value)}
            placeholder="연간 학원 운영 메모를 입력하세요 (예: 4주 단위 수업, 방학 및 시험대비 기간)"
            className="w-full text-xs sm:text-sm text-slate-700 placeholder:text-slate-400 bg-transparent border-b border-slate-300 focus:border-blue-600 focus:outline-none py-1.5 transition-colors"
          />
        </div>
      </div>

      {/* Interactive 4-Week Cycle Legend Strip */}
      <div className="no-print mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 pb-4 border-b border-slate-100">
        {cycleStats.map(({ cycle, weekCount, firstDate, lastDate }) => {
          const color = getCycleColor(cycle.colorId);
          const isActive = activeCycleId === cycle.id && toolMode === 'paint-cycle';
          return (
            <button
              key={cycle.id}
              type="button"
              onClick={() => onSelectCycleFromLegend(cycle.id)}
              title="클릭하면 이 회차 색으로 4주 칠하기가 활성화됩니다"
              className={`inline-flex items-center gap-1.5 text-xs py-1 px-1.5 rounded-md transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-100 ring-1 ring-slate-300 text-slate-900 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span
                className="w-3.5 h-2.5 rounded-[2px] border border-black/10 shrink-0"
                style={{ backgroundColor: color.swatchHex }}
              />
              <span className="whitespace-nowrap">{cycle.label}</span>
              <span className="text-[11px] text-slate-400 font-mono-num tabular-nums whitespace-nowrap">
                {weekCount > 0 && firstDate && lastDate
                  ? `${weekCount}주 (${formatKoreanDateShort(firstDate).split('(')[0]}~${formatKoreanDateShort(lastDate).split('(')[0]})`
                  : '0주'}
              </span>
            </button>
          );
        })}
      </div>

        {/* 12-Month Wall Poster Grid (3x4 on wide desktop & print) */}
        <div className="print-poster-grid grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-3 gap-x-7 gap-y-7">
          {Array.from({ length: 12 }, (_, idx) => (
            <MonthCard
              key={`${year}-${idx}`}
              year={year}
              monthIndex={idx}
              toolMode={toolMode}
              paintUnit={paintUnit}
              classDays={classDays}
              cycles={cycles}
              dateCycleMap={dateCycleMap}
              daySchedules={daySchedules}
              periods={periods}
              selectedDate={selectedDate}
              rangeAnchor={rangeAnchor}
              hoverDate={hoverDate}
              isDraggingPaint={isDraggingPaint}
              onCellMouseDown={onCellMouseDown}
              onCellMouseEnter={onCellMouseEnter}
              onWeekRowMouseDown={onWeekRowMouseDown}
              onWeekRowMouseEnter={onWeekRowMouseEnter}
            />
          ))}
        </div>

        {/* Bottom Academy Logo */}
        <div className="mt-8 pt-2 flex justify-center print:mt-4 print:pt-1">
          <img
            src="/assets/aistudio/logo_the_jaram_0638cf12.png"
            alt="더자람키즈센터 학원"
            className="h-9 sm:h-11 print:h-7 w-auto object-contain select-none"
          />
        </div>
      </div>
    </div>
  );
};
