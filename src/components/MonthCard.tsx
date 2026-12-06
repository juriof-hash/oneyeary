import React, { useMemo } from 'react';
import { getHolidayInfo } from '../data/koreanHolidays';
import {
  CycleDefinition,
  DaySchedule,
  PeriodSchedule,
  ToolMode,
} from '../types/calendar';
import {
  getCycleColor,
  getMonthWeekRows,
  MONTH_ENGLISH_NAMES,
  normalizeRange,
  PERIOD_PALETTE,
  WEEKDAY_SHORT_EN,
} from '../utils/dateUtils';

interface MonthCardProps {
  year: number;
  monthIndex: number; // 0..11
  toolMode: ToolMode;
  paintUnit: 'week' | 'day';
  classDays: number[];
  cycles: CycleDefinition[];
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
}

export const MonthCard: React.FC<MonthCardProps> = ({
  year,
  monthIndex,
  toolMode,
  paintUnit,
  classDays,
  cycles,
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
}) => {
  const rows = useMemo(() => getMonthWeekRows(year, monthIndex), [year, monthIndex]);

  const cycleById = useMemo(() => {
    const map: Record<string, CycleDefinition> = {};
    for (const c of cycles) map[c.id] = c;
    return map;
  }, [cycles]);

  const previewRange = useMemo(() => {
    if (toolMode !== 'range' || !rangeAnchor || !hoverDate) return null;
    return normalizeRange(rangeAnchor, hoverDate);
  }, [toolMode, rangeAnchor, hoverDate]);

  const hoverWeekSet = useMemo(() => {
    if (!hoverDate) return new Set<string>();
    if ((toolMode === 'paint-cycle' || toolMode === 'eraser') && paintUnit === 'week') {
      const targetRow = rows.find((r) => r.cells.some((c) => c.dateStr === hoverDate));
      if (!targetRow) return new Set<string>();
      return new Set(
        targetRow.cells
          .filter((c) => c.dateStr && classDays.includes(c.dayOfWeek))
          .map((c) => c.dateStr as string)
      );
    }
    return new Set<string>();
  }, [hoverDate, toolMode, paintUnit, rows, classDays]);

  const monthNumStr = String(monthIndex + 1).padStart(2, '0');
  const monthEnName = MONTH_ENGLISH_NAMES[monthIndex];

  const isWeekPaintMode =
    (toolMode === 'paint-cycle' || toolMode === 'eraser') && paintUnit === 'week';

  return (
    <section className="print-month-card flex flex-col select-none">
      {/* Month Header matching wall calendar */}
      <div className="flex items-baseline gap-1.5 mb-2 print:mb-1">
        <span className="font-display text-2xl print:text-xl font-bold tracking-tight text-slate-900 tabular-nums leading-none">
          {monthNumStr}
        </span>
        <span className="text-xs font-medium text-slate-500">
          / {monthEnName}
        </span>
      </div>

      {/* Weekday Header */}
      <div className="grid grid-cols-7 border-b border-slate-300 pb-1 mb-0.5">
        {WEEKDAY_SHORT_EN.map((wd, idx) => (
          <div
            key={wd}
            className={`text-center text-[9px] font-semibold tracking-wider ${
              idx === 0
                ? 'text-rose-600'
                : idx === 6
                  ? 'text-blue-600'
                  : 'text-slate-600'
            }`}
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Week Rows */}
      <div className="flex flex-col">
        {rows.map((row) => {
          const firstValidCell = row.cells.find((c) => c.dateStr !== null);
          const rowRepDate = firstValidCell?.dateStr ?? null;
          const isRowHovered = row.cells.some(
            (c) => c.dateStr && hoverWeekSet.has(c.dateStr)
          );

          return (
            <div
              key={row.weekKey}
              onMouseDown={(e) => {
                if (isWeekPaintMode && rowRepDate) {
                  onWeekRowMouseDown(rowRepDate, e);
                }
              }}
              onMouseEnter={() => {
                if (isWeekPaintMode && rowRepDate && isDraggingPaint) {
                  onWeekRowMouseEnter(rowRepDate);
                }
              }}
              className={`relative grid grid-cols-7 border-b border-slate-200/80 transition-colors ${
                isWeekPaintMode ? 'cursor-pointer' : ''
              } ${isRowHovered ? 'bg-blue-50/50' : ''}`}
            >
              {row.cells.map((cell, colIdx) => {
                if (!cell.dateStr || cell.dayNumber === null) {
                  return <div key={`empty-${row.weekKey}-${colIdx}`} className="min-h-[34px] print:min-h-[25px]" />;
                }

                const dateStr = cell.dateStr;
                const holiday = getHolidayInfo(dateStr);
                const daySchedule = daySchedules[dateStr];
                const isOffDay = daySchedule?.marker === 'off';

                // Determine active periods for this date
                const activePeriods = periods.filter(
                  (p) => dateStr >= p.startDate && dateStr <= p.endDate
                );
                const primaryPeriod = activePeriods[0] ?? null;
                const isExcludedByPeriod = activePeriods.some((p) => p.excludeFromClasses);

                // Cycle highlighter
                const cycleId = dateCycleMap[dateStr];
                const cycleDef = cycleId ? cycleById[cycleId] : undefined;
                const cycleColor = cycleDef ? getCycleColor(cycleDef.colorId) : null;

                // Check continuity with prev/next cell in the same week row for smooth marker stroke
                const prevCell = colIdx > 0 ? row.cells[colIdx - 1] : null;
                const nextCell = colIdx < 6 ? row.cells[colIdx + 1] : null;
                const isDateExcluded = (ds: string) =>
                  daySchedules[ds]?.marker === 'off' ||
                  periods.some(
                    (p) => p.excludeFromClasses && ds >= p.startDate && ds <= p.endDate
                  );
                const prevSameCycle =
                  Boolean(cycleId) &&
                  Boolean(prevCell?.dateStr) &&
                  dateCycleMap[prevCell!.dateStr!] === cycleId &&
                  !isDateExcluded(prevCell!.dateStr!);
                const nextSameCycle =
                  Boolean(cycleId) &&
                  Boolean(nextCell?.dateStr) &&
                  dateCycleMap[nextCell!.dateStr!] === cycleId &&
                  !isDateExcluded(nextCell!.dateStr!);

                const showHighlighter = Boolean(cycleColor) && !isOffDay && !isExcludedByPeriod;

                const isSelected = selectedDate === dateStr;
                const isRangeAnchor = rangeAnchor === dateStr;
                const inRangePreview =
                  previewRange !== null &&
                  dateStr >= previewRange[0] &&
                  dateStr <= previewRange[1];

                const isPreviewWeekCell = hoverWeekSet.has(dateStr);

                // Text color: Sunday / Public Holiday -> Crimson, Saturday -> Blue, else Slate
                const isRedText =
                  cell.dayOfWeek === 0 || Boolean(holiday?.isPublicHoliday);
                const isBlueText = !isRedText && cell.dayOfWeek === 6;

                const periodLabelOnCell =
                  primaryPeriod &&
                  (dateStr === primaryPeriod.startDate || colIdx === 0 || cell.dayNumber === 1)
                    ? primaryPeriod.title
                    : undefined;

                const dayScheduleLabel =
                  daySchedule?.title?.trim() ||
                  (daySchedule?.marker === 'off' ? '휴강' : undefined);

                const subLabel =
                  dayScheduleLabel ?? periodLabelOnCell ?? holiday?.name;

                const periodColor = primaryPeriod
                  ? PERIOD_PALETTE[primaryPeriod.colorId]
                  : null;

                // Tooltip text
                const tooltipParts: string[] = [dateStr];
                if (holiday) tooltipParts.push(holiday.name);
                if (cycleDef && showHighlighter) tooltipParts.push(`[${cycleDef.label}]`);
                if (activePeriods.length > 0) {
                  tooltipParts.push(
                    ...activePeriods.map((p) => `기간: ${p.title}`)
                  );
                }
                if (daySchedule?.title) {
                  tooltipParts.push(
                    `일정: ${daySchedule.time ? `${daySchedule.time} ` : ''}${daySchedule.title}`
                  );
                }

                return (
                  <div
                    key={dateStr}
                    title={tooltipParts.join(' · ')}
                    onMouseDown={(e) => {
                      if (!isWeekPaintMode) {
                        onCellMouseDown(dateStr, e);
                      }
                    }}
                    onMouseEnter={() => {
                      onCellMouseEnter(dateStr);
                    }}
                    className={`group relative min-h-[34px] print:min-h-[25px] flex flex-col items-center justify-start pt-[3px] pb-[4px] print:pt-[1.5px] print:pb-[3px] transition-colors ${
                      !isWeekPaintMode ? 'cursor-pointer' : ''
                    } ${
                      isSelected
                        ? 'ring-1.5 ring-inset ring-blue-600 bg-blue-50/40 z-10 print:ring-0 print:bg-transparent'
                        : ''
                    } ${
                      inRangePreview || isRangeAnchor
                        ? 'bg-indigo-100/80 print:bg-transparent'
                        : ''
                    } ${
                      isPreviewWeekCell && toolMode === 'paint-cycle' && !showHighlighter
                        ? 'bg-blue-100/50 print:bg-transparent'
                        : ''
                    }`}
                  >
                    {/* 4-Week Highlighter Band */}
                    {showHighlighter && cycleColor && (
                      <div
                        className="absolute top-[3px] h-[17px] pointer-events-none transition-opacity"
                        style={{
                          backgroundColor: cycleColor.bgHex,
                          left: prevSameCycle ? '0px' : '3px',
                          right: nextSameCycle ? '0px' : '3px',
                          borderTopLeftRadius: prevSameCycle ? '0px' : '3px',
                          borderBottomLeftRadius: prevSameCycle ? '0px' : '3px',
                          borderTopRightRadius: nextSameCycle ? '0px' : '3px',
                          borderBottomRightRadius: nextSameCycle ? '0px' : '3px',
                        }}
                      />
                    )}

                    {/* Hand-drawn Circle Marker (e.g. 7, 15 in photo) */}
                    {daySchedule?.marker === 'circle' && (
                      <svg
                        viewBox="0 0 28 24"
                        className="absolute top-[0px] w-[24px] h-[22px] pointer-events-none z-10"
                        fill="none"
                      >
                        <ellipse
                          cx="14"
                          cy="12"
                          rx="11"
                          ry="9.5"
                          stroke={daySchedule.color || '#DC2626'}
                          strokeWidth="1.6"
                          strokeDasharray="none"
                          transform="rotate(-8 14 12)"
                        />
                      </svg>
                    )}

                    {/* Date Number */}
                    <span
                      className={`relative z-10 text-[11.5px] leading-[16px] font-mono-num font-medium ${
                        isOffDay
                          ? 'line-through text-slate-400'
                          : isRedText
                            ? 'text-rose-600'
                            : isBlueText
                              ? 'text-blue-600'
                              : 'text-slate-800'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>

                    {/* Single-day schedule dot indicator (hidden in 'label' only and 'circle' modes) */}
                    {daySchedule &&
                      daySchedule.marker === 'none' &&
                      (daySchedule.title || daySchedule.memo) && (
                        <span
                          className="absolute top-[3px] right-[3px] w-[4.5px] h-[4.5px] rounded-full z-10"
                          style={{
                            backgroundColor: daySchedule.color || '#2563EB',
                          }}
                        />
                      )}

                    {/* Compact Day Schedule / Period / Holiday Label */}
                    {subLabel && (
                      <span
                        className={`relative z-10 max-w-full px-[1px] truncate ${
                          dayScheduleLabel
                            ? 'font-semibold'
                            : holiday?.isPublicHoliday
                              ? 'text-rose-500 font-medium'
                              : periodLabelOnCell && periodColor
                                ? 'font-semibold'
                                : 'text-slate-400'
                        }`}
                        style={{
                          fontSize: `${labelFontSizePt}pt`,
                          lineHeight: 1.15,
                          ...(dayScheduleLabel
                            ? {
                                color:
                                  daySchedule?.marker === 'off'
                                    ? '#DC2626'
                                    : daySchedule?.color || '#1D4ED8',
                              }
                            : !holiday?.isPublicHoliday &&
                                periodLabelOnCell &&
                                periodColor
                              ? { color: periodColor.text }
                              : {}),
                        }}
                      >
                        {subLabel}
                      </span>
                    )}

                    {/* Period Span Bar at bottom of cell */}
                    {primaryPeriod && periodColor && (
                      <div
                        className="absolute bottom-[1px] h-[3px] pointer-events-none z-10"
                        style={{
                          backgroundColor: periodColor.barBg,
                          left: dateStr === primaryPeriod.startDate ? '2px' : '0px',
                          right: dateStr === primaryPeriod.endDate ? '2px' : '0px',
                          borderTopLeftRadius:
                            dateStr === primaryPeriod.startDate ? '2px' : '0px',
                          borderBottomLeftRadius:
                            dateStr === primaryPeriod.startDate ? '2px' : '0px',
                          borderTopRightRadius:
                            dateStr === primaryPeriod.endDate ? '2px' : '0px',
                          borderBottomRightRadius:
                            dateStr === primaryPeriod.endDate ? '2px' : '0px',
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
};
