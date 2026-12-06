import React, { useState } from 'react';
import { Wand2, X } from 'lucide-react';
import { CycleColorId } from '../types/calendar';
import {
  CYCLE_PALETTE,
  getFirstMondayOfYear,
  WEEKDAY_SHORT_KO,
} from '../utils/dateUtils';

interface AutoFillModalProps {
  year: number;
  initialClassDays: number[];
  onClose: () => void;
  onApply: (config: {
    startDate: string;
    classDays: number[];
    skipHolidayWeeks: boolean;
    skipSinglePublicHolidays: boolean;
    skipVacationPeriods: boolean;
    colorSequence: CycleColorId[];
    cyclesToGenerate: number;
  }) => void;
}

const COLOR_PRESETS: { label: string; sequence: CycleColorId[] }[] = [
  { label: '라임 · 스카이 · 옐로우 (사진 스타일)', sequence: ['lime', 'sky', 'amber'] },
  { label: '라임 · 스카이 (2색 교차)', sequence: ['lime', 'sky'] },
  { label: '4계절 파스텔 (라임·스카이·코랄·라벤더)', sequence: ['lime', 'sky', 'coral', 'lavender'] },
  { label: '6색 전체 순환', sequence: ['lime', 'sky', 'amber', 'coral', 'lavender', 'mint'] },
];

export const AutoFillModal: React.FC<AutoFillModalProps> = ({
  year,
  initialClassDays,
  onClose,
  onApply,
}) => {
  const [startDate, setStartDate] = useState(() => getFirstMondayOfYear(year));
  const [classDays, setClassDays] = useState<number[]>(initialClassDays);
  const [skipHolidayWeeks, setSkipHolidayWeeks] = useState(true);
  const [skipSinglePublicHolidays, setSkipSinglePublicHolidays] = useState(false);
  const [skipVacationPeriods, setSkipVacationPeriods] = useState(true);
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [cyclesToGenerate, setCyclesToGenerate] = useState(12);

  const toggleDay = (idx: number) => {
    setClassDays((prev) =>
      prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx].sort()
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (classDays.length === 0) return;
    onApply({
      startDate,
      classDays,
      skipHolidayWeeks,
      skipSinglePublicHolidays,
      skipVacationPeriods,
      colorSequence: COLOR_PRESETS[selectedPresetIdx].sequence,
      cyclesToGenerate,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-blue-700" />
            <h2 className="font-display text-base font-bold text-slate-900">
              {year}년 4주 수업 자동 채우기
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                1회차 시작일
              </label>
              <input
                type="date"
                value={startDate}
                min={`${year}-01-01`}
                max={`${year}-12-31`}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                생성할 회차 수
              </label>
              <select
                value={cyclesToGenerate}
                onChange={(e) => setCyclesToGenerate(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none cursor-pointer"
              >
                <option value={10}>10회차 (40주)</option>
                <option value={12}>12회차 (48주)</option>
                <option value={13}>13회차 (52주 전체)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              수업 요일 선택
            </label>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAY_SHORT_KO.map((label, idx) => {
                const active = classDays.includes(idx);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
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
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              형광펜 색상 순서
            </label>
            <div className="flex flex-col gap-1.5">
              {COLOR_PRESETS.map((preset, idx) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSelectedPresetIdx(idx)}
                  className={`flex items-center justify-between px-3 py-2 text-xs rounded-lg border transition-colors cursor-pointer ${
                    selectedPresetIdx === idx
                      ? 'border-blue-600 bg-blue-50/50 text-slate-900 font-semibold'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{preset.label}</span>
                  <div className="flex items-center gap-1">
                    {preset.sequence.map((cid, i) => {
                      const c = CYCLE_PALETTE.find((p) => p.id === cid);
                      return (
                        <span
                          key={`${cid}-${i}`}
                          className="w-3.5 h-3.5 rounded-sm border border-black/10"
                          style={{ backgroundColor: c?.swatchHex }}
                        />
                      );
                    })}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1 border-t border-slate-100">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={skipHolidayWeeks}
                onChange={(e) => setSkipHolidayWeeks(e.target.checked)}
                className="accent-blue-700 rounded cursor-pointer"
              />
              <span>설날·추석 등 연휴(공휴일 2일 이상)가 포함된 주 건너뛰기</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={skipVacationPeriods}
                onChange={(e) => setSkipVacationPeriods(e.target.checked)}
                className="accent-blue-700 rounded cursor-pointer"
              />
              <span>등록된 휴원·방학 기간 건너뛰기</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={skipSinglePublicHolidays}
                onChange={(e) => setSkipSinglePublicHolidays(e.target.checked)}
                className="accent-blue-700 rounded cursor-pointer"
              />
              <span>개별 법정 공휴일 날짜만 색 제외하기</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={classDays.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
            >
              1년 4주 배정 적용하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
