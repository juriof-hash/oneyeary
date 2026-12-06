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
  labelFontSizePt: number;
  yearColor: string;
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
  labelFontSizePt,
  yearColor,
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
    <div className="print-poster relative overflow-hidden bg-white border border-slate-200 rounded-2xl shadow-xs px-5 sm:px-8 lg:px-10 pt-8 pb-8 print:px-[9mm] print:pt-[9mm] print:pb-[11mm] flex-1 min-w-0">
      {/* Poster Background Image */}
      <img
        src="/assets/aistudio/image_7bb96e9c.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 w-full h-full object-fill z-0"
      />

      <div className="relative z-10 flex flex-col print:h-full print:justify-between">
        {/* Poster Top Header: Year at 1/3 point & Logo at 2/3 point */}
        <div className="flex flex-col gap-4 pb-5 mb-5 border-b border-slate-200/90 print:gap-0 print:pb-[2.5mm] print:mb-[3.5mm] print:border-slate-300">
          <div className="flex flex-col items-center gap-3 sm:grid sm:grid-cols-6 sm:items-center print:grid print:grid-cols-6 print:items-center">
            <div className="sm:col-start-2 sm:col-span-2 print:col-start-2 print:col-span-2 flex justify-center">
              <h1
                className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight leading-none tabular-nums print:text-[42px]"
                style={{ color: yearColor }}
              >
                {year}
              </h1>
            </div>
            <div className="sm:col-start-4 sm:col-span-2 print:col-start-4 print:col-span-2 flex justify-center">
              <img
                src="/assets/aistudio/logo_the_jaram_0638cf12.png"
                alt="더자람키즈센터 학원"
                className="h-9 sm:h-10 print:h-[8.5mm] w-auto object-contain select-none"
              />
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
            <span className="whitespace-nowrap">{cycles.length}개 회차</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">수업 표시 {totalMarkedDays}일</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">기간 일정 {yearPeriodsCount}건</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">날짜 메모 {totalDayNotes}건</span>
          </div>

          {/* Editable "memo." area inspired directly by the wall calendar photo */}
          <div className="no-print w-full max-w-xl mx-auto flex flex-col">
            <div className="flex items-center justify-between mb-0.5">
              <span className="font-display text-xs font-bold text-slate-700 tracking-tight">
                memo.
              </span>
            </div>
            <input
              type="text"
              value={yearMemo}
              onChange={(e) => onYearMemoChange(e.target.value)}
              placeholder="연간 학원 운영 메모를 입력하세요 (예: 4주 단위 수업, 방학 및 시험대비 기간)"
              className="w-full text-xs sm:text-sm text-slate-700 placeholder:text-slate-400 bg-transparent border-b border-slate-300 focus:border-blue-600 focus:outline-none py-1 transition-colors"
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
        <div className="print-poster-grid grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-3 gap-x-7 gap-y-7 print:flex-1 print:content-between">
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
              labelFontSizePt={labelFontSizePt}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
