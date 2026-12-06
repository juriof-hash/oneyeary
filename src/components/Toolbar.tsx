import React, { useState } from 'react';
import {
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Highlighter,
  Minus,
  MousePointerClick,
  Plus,
  Settings2,
  Type,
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
  labelFontSizePt: number;
  onLabelFontSizeChange: (nextPt: number) => void;
  yearColor: string;
  onYearColorChange: (colorHex: string) => void;
}

const YEAR_SELECT_OPTIONS = Array.from({ length: 31 }, (_, i) => 2020 + i);
const YEAR_COLOR_PRESETS = [
  { label: '딥 블루', hex: '#1E40AF' },
  { label: '네이비', hex: '#0F172A' },
  { label: '스카이 블루', hex: '#0284C7' },
  { label: '에메랄드', hex: '#059669' },
  { label: '올리브 그린', hex: '#65A30D' },
  { label: '로즈 레드', hex: '#E11D48' },
  { label: '앰버 오렌지', hex: '#D97706' },
  { label: '바이올렛', hex: '#7C3AED' },
];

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
  labelFontSizePt,
  onLabelFontSizeChange,
  yearColor,
  onYearColorChange,
}) => {
  const [showWeekdayMenu, setShowWeekdayMenu] = useState(false);
  const [showYearColorMenu, setShowYearColorMenu] = useState(false);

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
        {/* Left: Unlimited Year Switcher & Class Weekdays */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/70">
            <button
              type="button"
              onClick={() => onYearChange(Math.max(1990, year - 1))}
              title="이전 연도"
              aria-label="이전 연도"
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            {[year - 1, year, year + 1].map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => onYearChange(y)}
                className={`px-2.5 py-1 text-xs font-semibold font-mono-num rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  year === y
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {y}
              </button>
            ))}

            <button
              type="button"
              onClick={() => onYearChange(Math.min(2100, year + 1))}
              title="다음 연도"
              aria-label="다음 연도"
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <select
              value={YEAR_SELECT_OPTIONS.includes(year) ? year : ''}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v) && v >= 1990) onYearChange(v);
              }}
              aria-label="연도 직접 선택"
              title="연도 바로 이동 (2020~2050)"
              className="ml-0.5 pl-1.5 pr-1 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 bg-transparent border-l border-slate-200 focus:outline-none cursor-pointer"
            >
              {!YEAR_SELECT_OPTIONS.includes(year) && (
                <option value={year}>{year}년</option>
              )}
              {YEAR_SELECT_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}년
                </option>
              ))}
            </select>
          </div>

          {/* Year Heading Color Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowYearColorMenu((v) => !v)}
              title="포스터 연도 글씨 색상 변경"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                style={{ backgroundColor: yearColor }}
              />
              <span>연도 색</span>
            </button>

            {showYearColorMenu && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setShowYearColorMenu(false)}
                />
                <div className="absolute left-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-30">
                  <div className="text-xs font-semibold text-slate-800 mb-2">
                    {year} 연도 색상 선택
                  </div>
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    {YEAR_COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => {
                          onYearColorChange(preset.hex);
                          setShowYearColorMenu(false);
                        }}
                        title={preset.label}
                        className={`w-full h-7 rounded-lg border transition-transform cursor-pointer ${
                          yearColor.toLowerCase() === preset.hex.toLowerCase()
                            ? 'scale-105 ring-2 ring-offset-1 ring-slate-900 border-white'
                            : 'border-black/10 hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.hex }}
                        aria-label={preset.label}
                      />
                    ))}
                  </div>
                  <label className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600 cursor-pointer">
                    <span>직접 색상 지정</span>
                    <input
                      type="color"
                      value={yearColor}
                      onChange={(e) => onYearColorChange(e.target.value)}
                      className="w-8 h-6 rounded border border-slate-200 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>
              </>
            )}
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

          {/* 0.5pt Stepper for Calendar Label Font Size */}
          <div
            className="inline-flex items-center gap-1 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg"
            title="달력 날짜 아래 라벨(일정·공휴일·기간) 글씨 크기 조절 (0.5pt 단위)"
          >
            <Type className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="text-[11px] text-slate-600 whitespace-nowrap mr-0.5">
              라벨
            </span>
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
