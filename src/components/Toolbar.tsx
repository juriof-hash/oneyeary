import React, { useState } from 'react';
import {
  CalendarRange,
  ChevronDown,
  Eraser,
  Highlighter,
  MousePointerClick,
  Plus,
  Settings2,
} from 'lucide-react';
import { CycleDefinition, ToolMode } from '../types/calendar';
import { getCycleColor, WEEKDAY_SHORT_KO } from '../utils/dateUtils';

interface ToolbarProps {
  year: number;
  onYearChange: (year: number) => void;
  toolMode: ToolMode;
  onToolModeChange: (mode: ToolMode) => void;
  paintUnit: 'week' | 'day';
  onPaintUnitChange: (unit: 'week' | 'day') => void;
  cycles: CycleDefinition[];
  activeCycleId: string;
  onActiveCycleChange: (cycleId: string) => void;
  onAddNewCycle: () => void;
  autoAdvanceCycle: boolean;
  onAutoAdvanceChange: (val: boolean) => void;
  classDays: number[];
  onToggleClassDay: (dayIndex: number) => void;
  rangeAnchor: string | null;
  onCancelRange: () => void;
}

const SUPPORTED_YEARS = [2025, 2026, 2027];

export const Toolbar: React.FC<ToolbarProps> = ({
  year,
  onYearChange,
  toolMode,
  onToolModeChange,
  paintUnit,
  onPaintUnitChange,
  cycles,
  activeCycleId,
  onActiveCycleChange,
  onAddNewCycle,
  autoAdvanceCycle,
  onAutoAdvanceChange,
  classDays,
  onToggleClassDay,
  rangeAnchor,
  onCancelRange,
}) => {
  const [showWeekdayMenu, setShowWeekdayMenu] = useState(false);

  const activeCycle = cycles.find((c) => c.id === activeCycleId) ?? cycles[0];
  const activeColor = activeCycle ? getCycleColor(activeCycle.colorId) : null;

  const classDaysLabel =
    classDays.length === 5 &&
    [1, 2, 3, 4, 5].every((d) => classDays.includes(d))
      ? '월~금'
      : classDays.length === 0
        ? '요일 미선택'
        : classDays
            .slice()
            .sort((a, b) => a - b)
            .map((d) => WEEKDAY_SHORT_KO[d])
            .join('·');

  return (
    <div className="no-print bg-white border-b border-slate-200">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Year Switcher & Class Weekdays */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/70">
            {SUPPORTED_YEARS.map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => onYearChange(y)}
                className={`px-3 py-1 text-xs font-semibold font-mono-num rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  year === y
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {y}
              </button>
            ))}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowWeekdayMenu((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5 text-slate-500" />
              <span>수업 요일: {classDaysLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {showWeekdayMenu && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setShowWeekdayMenu(false)}
                />
                <div className="absolute left-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-30">
                  <div className="text-xs font-semibold text-slate-800 mb-2">
                    주간 4주 칠하기 기본 요일
                  </div>
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {WEEKDAY_SHORT_KO.map((label, idx) => {
                      const active = classDays.includes(idx);
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => onToggleClassDay(idx)}
                          className={`py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    주 단위로 클릭하면 선택한 요일에 형광펜이 한 번에 표시됩니다.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Center: Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/70 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => onToolModeChange('inspect')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              toolMode === 'inspect'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>날짜 메모</span>
          </button>
          <button
            type="button"
            onClick={() => onToolModeChange('paint-cycle')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              toolMode === 'paint-cycle'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Highlighter className="w-3.5 h-3.5" />
            <span>4주 수업 칠하기</span>
          </button>
          <button
            type="button"
            onClick={() => onToolModeChange('range')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              toolMode === 'range'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5" />
            <span>기간 일정 지정</span>
          </button>
          <button
            type="button"
            onClick={() => onToolModeChange('eraser')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              toolMode === 'eraser'
                ? 'bg-white text-rose-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>지우개</span>
          </button>
        </div>

        {/* Right: Contextual Tool Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {(toolMode === 'paint-cycle' || toolMode === 'eraser') && (
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/70">
              <button
                type="button"
                onClick={() => onPaintUnitChange('week')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  paintUnit === 'week'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                주 단위 클릭
              </button>
              <button
                type="button"
                onClick={() => onPaintUnitChange('day')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  paintUnit === 'day'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                하루 단위 클릭
              </button>
            </div>
          )}

          {toolMode === 'paint-cycle' && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                {activeColor && (
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-black/10 shrink-0"
                    style={{ backgroundColor: activeColor.swatchHex }}
                  />
                )}
                <select
                  value={activeCycleId}
                  onChange={(e) => onActiveCycleChange(e.target.value)}
                  aria-label="활성 수업 회차 선택"
                  className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer pr-1"
                >
                  {cycles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onAddNewCycle}
                  title="새 회차 추가"
                  className="p-0.5 text-slate-500 hover:text-blue-700 hover:bg-white rounded transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <label
                className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 cursor-pointer select-none whitespace-nowrap"
                title="4주를 칠하면 자동으로 다음 회차 색으로 넘어갑니다"
              >
                <input
                  type="checkbox"
                  checked={autoAdvanceCycle}
                  onChange={(e) => onAutoAdvanceChange(e.target.checked)}
                  className="accent-blue-700 rounded cursor-pointer"
                />
                <span>4주마다 자동 다음 회차</span>
              </label>
            </div>
          )}

          {toolMode === 'range' && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-600">
                {rangeAnchor
                  ? `시작일 ${rangeAnchor} 선택됨 · 종료일을 클릭하세요`
                  : '달력에서 시작 날짜와 종료 날짜를 차례로 클릭하세요'}
              </span>
              {rangeAnchor && (
                <button
                  type="button"
                  onClick={onCancelRange}
                  className="px-2 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  취소
                </button>
              )}
            </div>
          )}

          {toolMode === 'inspect' && (
            <span className="text-xs text-slate-500 hidden xl:inline">
              날짜를 클릭해 메모·동그라미·휴강을 기록하세요
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
