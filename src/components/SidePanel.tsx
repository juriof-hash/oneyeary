import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CalendarRange,
  Check,
  Edit3,
  Layers,
  Minus,
  Plus,
  StickyNote,
  Trash2,
  Type,
  Wand2,
} from 'lucide-react';
import { getHolidayInfo } from '../data/koreanHolidays';
import {
  CycleColorId,
  CycleDefinition,
  DayMarkerStyle,
  DaySchedule,
  PeriodSchedule,
} from '../types/calendar';
import {
  CYCLE_PALETTE,
  formatDateStr,
  formatKoreanDateShort,
  getCycleColor,
  parseDateStr,
  PERIOD_PALETTE,
} from '../utils/dateUtils';

export type SideTab = 'day' | 'periods' | 'cycles';

interface SidePanelProps {
  year: number;
  activeTab: SideTab;
  onTabChange: (tab: SideTab) => void;
  selectedDate: string | null;
  onSelectDate: (dateStr: string) => void;
  cycles: CycleDefinition[];
  dateCycleMap: Record<string, string>;
  onAssignDateMonthClass: (
    dateStr: string,
    monthNum: number | null,
    applyToWeek: boolean
  ) => void;
  daySchedules: Record<string, DaySchedule>;
  onSaveDaySchedule: (schedule: DaySchedule) => void;
  onDeleteDaySchedule: (dateStr: string) => void;
  periods: PeriodSchedule[];
  onOpenNewPeriod: () => void;
  onEditPeriod: (period: PeriodSchedule) => void;
  onDeletePeriod: (periodId: string) => void;
  onStartRangeDrag: () => void;
  onUpdateCycle: (cycleId: string, updates: Partial<CycleDefinition>) => void;
  onAddCycle: () => void;
  onDeleteCycle: (cycleId: string) => void;
  onSelectCycleBrush: (cycleId: string) => void;
  onOpenAutoFill: () => void;
  stickyNote: string;
  onStickyNoteChange: (note: string) => void;
  labelFontSizePt: number;
  onLabelFontSizeChange: (nextPt: number) => void;
}

const MARKER_COLORS = ['#DC2626', '#2563EB', '#059669', '#D97706', '#7C3AED'];

export const SidePanel: React.FC<SidePanelProps> = ({
  year,
  activeTab,
  onTabChange,
  selectedDate,
  onSelectDate,
  cycles,
  dateCycleMap,
  onAssignDateMonthClass,
  daySchedules,
  onSaveDaySchedule,
  onDeleteDaySchedule,
  periods,
  onOpenNewPeriod,
  onEditPeriod,
  onDeletePeriod,
  onStartRangeDrag,
  onUpdateCycle,
  onAddCycle,
  onDeleteCycle,
  onSelectCycleBrush,
  onOpenAutoFill,
  stickyNote,
  onStickyNoteChange,
  labelFontSizePt,
  onLabelFontSizeChange,
}) => {
  const existingDay = selectedDate ? daySchedules[selectedDate] : undefined;

  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [memo, setMemo] = useState('');
  const [marker, setMarker] = useState<DayMarkerStyle>('circle');
  const [color, setColor] = useState('#DC2626');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [applyMonthToWeek, setApplyMonthToWeek] = useState(false);
  const [countMode, setCountMode] = useState<'calendar' | 'assigned'>('assigned');

  useEffect(() => {
    if (existingDay) {
      setTitle(existingDay.title || '');
      setTime(existingDay.time || '');
      setMemo(existingDay.memo || '');
      setMarker(existingDay.marker || 'label');
      setColor(existingDay.color || '#DC2626');
    } else {
      setTitle('');
      setTime('');
      setMemo('');
      setMarker('label');
      setColor('#DC2626');
    }
    setSavedFeedback(false);
  }, [selectedDate, existingDay]);

  const handleSaveDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;
    if (!title.trim() && !memo.trim() && (marker === 'none' || marker === 'label')) {
      onDeleteDaySchedule(selectedDate);
      return;
    }
    onSaveDaySchedule({
      date: selectedDate,
      title: title.trim() || (marker === 'off' ? '휴강' : '일정'),
      time: time.trim() || undefined,
      memo: memo.trim() || undefined,
      marker,
      color,
    });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1500);
  };

  const selectedHoliday = selectedDate ? getHolidayInfo(selectedDate) : undefined;
  const selectedCycleId = selectedDate ? dateCycleMap[selectedDate] : undefined;
  const selectedCycle = cycles.find((c) => c.id === selectedCycleId);
  const selectedPeriods = useMemo(() => {
    if (!selectedDate) return [];
    return periods.filter(
      (p) => selectedDate >= p.startDate && selectedDate <= p.endDate
    );
  }, [periods, selectedDate]);

  const sortedDaySchedules = useMemo(() => {
    return Object.values(daySchedules)
      .filter((d) => d.date.startsWith(`${year}-`))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [daySchedules, year]);

  const sortedPeriods = useMemo(() => {
    return periods
      .filter(
        (p) =>
          p.startDate.startsWith(`${year}-`) || p.endDate.startsWith(`${year}-`)
      )
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [periods, year]);

  const cycleMetrics = useMemo(() => {
    const counts: Record<string, { days: number; weeks: Set<string> }> = {};
    for (const c of cycles) {
      counts[c.id] = { days: 0, weeks: new Set<string>() };
    }
    for (const [ds, cid] of Object.entries(dateCycleMap)) {
      if (!ds.startsWith(`${year}-`) || !counts[cid]) continue;
      counts[cid].days += 1;
      const d = parseDateStr(ds);
      const sun = new Date(d);
      sun.setDate(d.getDate() - d.getDay());
      counts[cid].weeks.add(formatDateStr(sun));
    }
    return counts;
  }, [cycles, dateCycleMap, year]);

  const { monthlyClassCounts, totalYearClassDays } = useMemo(() => {
    const counts = Array<number>(12).fill(0);
    let total = 0;
    const cycleById: Record<string, CycleDefinition> = {};
    for (const c of cycles) cycleById[c.id] = c;

    for (const [ds, cid] of Object.entries(dateCycleMap)) {
      if (!cid || !ds.startsWith(`${year}-`)) continue;
      if (daySchedules[ds]?.marker === 'off') continue;
      const excludedByPeriod = periods.some(
        (p) => p.excludeFromClasses && ds >= p.startDate && ds <= p.endDate
      );
      if (excludedByPeriod) continue;

      if (countMode === 'calendar') {
        const monthIdx = Number(ds.slice(5, 7)) - 1;
        if (monthIdx >= 0 && monthIdx < 12) {
          counts[monthIdx] += 1;
          total += 1;
        }
      } else {
        const cycle = cycleById[cid];
        const mNum = cycle?.order;
        if (mNum && mNum >= 1 && mNum <= 12) {
          counts[mNum - 1] += 1;
          total += 1;
        }
      }
    }
    return { monthlyClassCounts: counts, totalYearClassDays: total };
  }, [cycles, dateCycleMap, daySchedules, periods, year, countMode]);

  return (
    <aside className="no-print w-full lg:w-[340px] xl:w-[360px] shrink-0 lg:sticky lg:top-[72px] lg:max-h-[calc(100vh-88px)] lg:overflow-y-auto thin-scrollbar lg:pr-1 flex flex-col gap-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col shrink-0">
        {/* Segmented Tabs */}
        <div className="grid grid-cols-3 p-1 bg-slate-100 border-b border-slate-200">
          <button
            type="button"
            onClick={() => onTabChange('day')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'day'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>날짜 일정</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('periods')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'periods'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5" />
            <span>기간 일정</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('cycles')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'cycles'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>4주 회차</span>
          </button>
        </div>

        {/* Tab 1: Single Day Schedule Inspector */}
        {activeTab === 'day' && (
          <div className="p-4 flex flex-col gap-4">
            {selectedDate ? (
              <>
                <div className="pb-3 border-b border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-slate-900 tabular-nums">
                      {selectedDate} · {formatKoreanDateShort(selectedDate)}
                    </h2>
                    {selectedHoliday && (
                      <span
                        className={`text-xs font-semibold ${
                          selectedHoliday.isPublicHoliday
                            ? 'text-rose-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {selectedHoliday.name}
                      </span>
                    )}
                  </div>

                  {/* 1-Click Month Class Adjustment (몇 월 수업인지 조정) */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold text-slate-700">
                        수업 월 지정
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={applyMonthToWeek}
                          onChange={(e) => setApplyMonthToWeek(e.target.checked)}
                          className="accent-blue-700 rounded cursor-pointer"
                        />
                        <span>이 주 수업일 전체 적용</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {Array.from({ length: 12 }, (_, idx) => {
                        const monthNum = idx + 1;
                        const matchingCycle =
                          cycles.find((c) => c.order === monthNum) ??
                          cycles.find((c) => c.label.startsWith(`${monthNum}월`));
                        const isAssigned =
                          Boolean(selectedCycle) &&
                          matchingCycle?.id === selectedCycle?.id;
                        const swatchColor = matchingCycle
                          ? getCycleColor(matchingCycle.colorId)
                          : CYCLE_PALETTE[idx % 3];

                        return (
                          <button
                            key={monthNum}
                            type="button"
                            onClick={() =>
                              onAssignDateMonthClass(
                                selectedDate,
                                isAssigned && !applyMonthToWeek ? null : monthNum,
                                applyMonthToWeek
                              )
                            }
                            className={`flex items-center justify-center gap-1 py-1.5 px-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                              isAssigned
                                ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-[2px] border border-black/15 shrink-0"
                              style={{ backgroundColor: swatchColor.swatchHex }}
                            />
                            <span className="tabular-nums">{monthNum}월</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onAssignDateMonthClass(
                          selectedDate,
                          null,
                          applyMonthToWeek
                        )
                      }
                      disabled={!selectedCycleId && !applyMonthToWeek}
                      className={`mt-1.5 w-full py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                        !selectedCycleId
                          ? 'bg-slate-100 text-slate-400 border-slate-200 font-medium'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 font-medium'
                      }`}
                    >
                      {applyMonthToWeek
                        ? '이 주 수업 표시 해제 (미배정)'
                        : '이 날짜 수업 표시 해제 (미배정)'}
                    </button>

                    {existingDay?.marker === 'off' && (
                      <p className="mt-1.5 text-[11px] text-rose-600">
                        현재 이 날짜는 &apos;당일 휴강 처리&apos; 되어 있어 달력 형광펜이 숨겨집니다.
                      </p>
                    )}
                  </div>

                  {selectedPeriods.length > 0 && (
                    <div className="mt-2.5 flex flex-col gap-1">
                      {selectedPeriods.map((p) => {
                        const pColor = PERIOD_PALETTE[p.colorId];
                        return (
                          <div
                            key={p.id}
                            className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-md border border-slate-200/80"
                            style={{ backgroundColor: pColor.pillBg }}
                          >
                            <span className="font-semibold" style={{ color: pColor.text }}>
                              기간: {p.title}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {p.excludeFromClasses ? '휴강 포함' : '수업 병행'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Single-day schedule form */}
                <form onSubmit={handleSaveDay} className="flex flex-col gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      특정 날짜 일정
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="예: 보강 수업, 레벨 테스트, 학원 설명회"
                      className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        시간 (선택)
                      </label>
                      <input
                        type="text"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        placeholder="예: 18:00~20:30"
                        className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        달력 표시
                      </label>
                      <select
                        value={marker}
                        onChange={(e) =>
                          setMarker(e.target.value as DayMarkerStyle)
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none cursor-pointer"
                      >
                        <option value="label">라벨만 표시</option>
                        <option value="circle">동그라미 + 라벨</option>
                        <option value="none">점 + 라벨</option>
                        <option value="off">당일 휴강 처리</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      표시 색상
                    </label>
                    <div className="flex items-center gap-2">
                      {MARKER_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColor(c)}
                          className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                            color === c
                              ? 'scale-110 ring-2 ring-offset-1 ring-slate-900 border-white'
                              : 'border-black/10'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`색상 ${c}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      메모
                    </label>
                    <textarea
                      rows={2}
                      value={memo}
                      onChange={(e) => setMemo(e.target.value)}
                      placeholder="세부 안내사항을 입력하세요"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                      <Type className="w-3.5 h-3.5 text-slate-400" />
                      <span>달력 라벨 글씨 크기</span>
                    </span>
                    <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() =>
                          onLabelFontSizeChange(
                            Math.max(4, Math.round((labelFontSizePt - 0.5) * 2) / 2)
                          )
                        }
                        disabled={labelFontSizePt <= 4}
                        className="p-0.5 text-slate-600 hover:text-slate-900 hover:bg-white disabled:opacity-40 rounded cursor-pointer"
                        aria-label="라벨 글씨 작게"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-semibold font-mono-num tabular-nums text-slate-800 w-10 text-center">
                        {labelFontSizePt.toFixed(1)}pt
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onLabelFontSizeChange(
                            Math.min(10, Math.round((labelFontSizePt + 0.5) * 2) / 2)
                          )
                        }
                        disabled={labelFontSizePt >= 10}
                        className="p-0.5 text-slate-600 hover:text-slate-900 hover:bg-white disabled:opacity-40 rounded cursor-pointer"
                        aria-label="라벨 글씨 크게"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                    >
                      {savedFeedback ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>저장됨</span>
                        </>
                      ) : (
                        <span>일정 저장</span>
                      )}
                    </button>
                    {existingDay && (
                      <button
                        type="button"
                        onClick={() => onDeleteDaySchedule(selectedDate)}
                        className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                        title="일정 삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </form>
              </>
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                달력에서 날짜를 클릭하면 해당 날짜의 일정과 휴강 여부를 설정할 수 있습니다.
              </div>
            )}

            {/* List of all single-day schedules in this year */}
            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">
                  {year}년 등록된 날짜 일정 ({sortedDaySchedules.length})
                </span>
              </div>
              {sortedDaySchedules.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  아직 등록된 날짜 일정이 없습니다.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {sortedDaySchedules.map((item) => (
                    <button
                      key={item.date}
                      type="button"
                      onClick={() => onSelectDate(item.date)}
                      className={`w-full text-left py-2 px-2 rounded-md flex items-start justify-between gap-2 hover:bg-slate-50 transition-colors cursor-pointer ${
                        selectedDate === item.date ? 'bg-blue-50/70' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.color || '#2563EB' }}
                          />
                          <span className="text-xs font-semibold text-slate-800 truncate">
                            {item.title}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 font-mono-num tabular-nums">
                          {formatKoreanDateShort(item.date)}
                          {item.time ? ` · ${item.time}` : ''}
                          {item.marker === 'off' ? ' · 휴강' : ''}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Period Schedules */}
        {activeTab === 'periods' && (
          <div className="p-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenNewPeriod}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>직접 입력</span>
              </button>
              <button
                type="button"
                onClick={onStartRangeDrag}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors cursor-pointer"
              >
                <CalendarRange className="w-3.5 h-3.5" />
                <span>달력에서 선택</span>
              </button>
            </div>

            {sortedPeriods.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 leading-relaxed">
                방학, 상담주간, 특강 등 여러 날에 걸친 기간 일정을 추가해 보세요.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {sortedPeriods.map((period) => {
                  const pColor = PERIOD_PALETTE[period.colorId];
                  const dayDiff =
                    Math.round(
                      (parseDateStr(period.endDate).getTime() -
                        parseDateStr(period.startDate).getTime()) /
                        86400000
                    ) + 1;

                  return (
                    <div key={period.id} className="py-3 flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: pColor.barBg }}
                          />
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {period.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onEditPeriod(period)}
                            className="p-1 text-slate-400 hover:text-blue-700 rounded cursor-pointer"
                            title="수정"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePeriod(period.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title="삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-slate-500 font-mono-num tabular-nums flex items-center gap-1.5 flex-wrap">
                        <span>
                          {formatKoreanDateShort(period.startDate)} ~{' '}
                          {formatKoreanDateShort(period.endDate)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{dayDiff}일간</span>
                        {period.excludeFromClasses && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-rose-600 font-medium">
                              휴강(4주 제외)
                            </span>
                          </>
                        )}
                      </div>
                      {period.memo && (
                        <p className="text-xs text-slate-500">{period.memo}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: 4-Week Cycle Manager */}
        {activeTab === 'cycles' && (
          <div className="p-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenAutoFill}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>4주 자동 채우기</span>
              </button>
              <button
                type="button"
                onClick={onAddCycle}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>새 회차 추가</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {cycles.map((cycle) => {
                const metric = cycleMetrics[cycle.id];
                const weekCount = metric ? metric.weeks.size : 0;
                const dayCount = metric ? metric.days : 0;
                const color = getCycleColor(cycle.colorId);

                return (
                  <div key={cycle.id} className="py-2.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectCycleBrush(cycle.id)}
                          title="이 회차 색으로 달력 칠하기"
                          className="w-5 h-5 rounded-md border border-black/15 shrink-0 cursor-pointer hover:scale-105 transition-transform"
                          style={{ backgroundColor: color.swatchHex }}
                        />
                        <input
                          type="text"
                          value={cycle.label}
                          onChange={(e) =>
                            onUpdateCycle(cycle.id, { label: e.target.value })
                          }
                          className="w-full text-xs font-semibold text-slate-900 bg-transparent border-b border-transparent focus:border-blue-600 focus:outline-none py-0.5"
                        />
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[11px] font-mono-num tabular-nums ${
                            weekCount === 4
                              ? 'text-emerald-700 font-semibold'
                              : weekCount > 0
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-400'
                          }`}
                        >
                          {weekCount}주 ({dayCount}일)
                        </span>
                        {cycles.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteCycle(cycle.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title="회차 삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Color swatches */}
                    <div className="flex items-center gap-1.5 pl-7">
                      {CYCLE_PALETTE.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            onUpdateCycle(cycle.id, {
                              colorId: p.id as CycleColorId,
                            })
                          }
                          title={p.name}
                          className={`w-4 h-4 rounded-sm border cursor-pointer transition-transform ${
                            cycle.colorId === p.id
                              ? 'scale-115 ring-1.5 ring-slate-900 border-white'
                              : 'border-black/10 opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: p.swatchHex }}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Monthly Class Day Count Summary (1월~12월) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800">
              월별 수업 일수
            </span>
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200/70">
              <button
                type="button"
                onClick={() => setCountMode('assigned')}
                className={`px-1.5 py-0.5 text-[10px] font-semibold rounded transition-colors cursor-pointer ${
                  countMode === 'assigned'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                수업월
              </button>
              <button
                type="button"
                onClick={() => setCountMode('calendar')}
                className={`px-1.5 py-0.5 text-[10px] font-semibold rounded transition-colors cursor-pointer ${
                  countMode === 'calendar'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                달력월
              </button>
            </div>
          </div>
          <span className="text-xs font-semibold text-blue-700 font-mono-num tabular-nums">
            총 {totalYearClassDays}일
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {monthlyClassCounts.map((count, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/70 text-xs tabular-nums"
            >
              <span className="text-slate-500 font-medium">{idx + 1}월</span>
              <span
                className={`font-mono-num ${
                  count > 0
                    ? 'text-slate-900 font-semibold'
                    : 'text-slate-400 font-normal'
                }`}
              >
                {count}일
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Sticky Post-it Note Card (inspired by the yellow post-it in the photo!) */}
      <div className="bg-[#FEF9C3] border border-amber-200/80 rounded-2xl p-4 shadow-xs shrink-0">
        <div className="flex items-center gap-1.5 mb-2 text-amber-900">
          <StickyNote className="w-4 h-4" />
          <span className="text-xs font-bold">포스트잇 메모</span>
        </div>
        <textarea
          rows={3}
          value={stickyNote}
          onChange={(e) => onStickyNoteChange(e.target.value)}
          placeholder="자유롭게 학원 메모, 공지, 할 일을 적어두세요."
          className="w-full bg-transparent text-xs text-amber-950 placeholder:text-amber-700/60 focus:outline-none resize-none leading-relaxed"
        />
      </div>
    </aside>
  );
};
