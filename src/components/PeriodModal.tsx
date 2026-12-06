import React, { useState } from 'react';
import { CalendarRange, X } from 'lucide-react';
import { PeriodColorId, PeriodSchedule } from '../types/calendar';
import { normalizeRange, PERIOD_PALETTE } from '../utils/dateUtils';

interface PeriodModalProps {
  year: number;
  initialPeriod?: PeriodSchedule | null;
  initialStartDate?: string;
  initialEndDate?: string;
  onClose: () => void;
  onSave: (period: PeriodSchedule) => void;
}

const PRESET_LABELS = [
  '여름방학',
  '겨울방학',
  '학부모 상담주간',
  '특강 주간',
  '시험 대비 기간',
  '학원 휴원',
];

export const PeriodModal: React.FC<PeriodModalProps> = ({
  year,
  initialPeriod,
  initialStartDate,
  initialEndDate,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(initialPeriod?.title ?? '');
  const [startDate, setStartDate] = useState(
    initialPeriod?.startDate ?? initialStartDate ?? `${year}-08-03`
  );
  const [endDate, setEndDate] = useState(
    initialPeriod?.endDate ?? initialEndDate ?? `${year}-08-07`
  );
  const [colorId, setColorId] = useState<PeriodColorId>(
    initialPeriod?.colorId ?? 'indigo'
  );
  const [excludeFromClasses, setExcludeFromClasses] = useState(
    initialPeriod?.excludeFromClasses ?? false
  );
  const [memo, setMemo] = useState(initialPeriod?.memo ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate || !endDate) return;
    const [normStart, normEnd] = normalizeRange(startDate, endDate);
    onSave({
      id: initialPeriod?.id ?? `period-${Date.now()}`,
      title: title.trim(),
      startDate: normStart,
      endDate: normEnd,
      colorId,
      excludeFromClasses,
      memo: memo.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-indigo-700" />
            <h2 className="font-display text-base font-bold text-slate-900">
              {initialPeriod ? '기간 일정 수정' : '새 기간 일정 추가'}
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
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              기간 이름 (빠른 선택 또는 직접 입력)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {PRESET_LABELS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setTitle(preset);
                    if (preset.includes('방학') || preset.includes('휴원')) {
                      setExcludeFromClasses(true);
                      setColorId('rose');
                    } else if (preset.includes('상담')) {
                      setExcludeFromClasses(false);
                      setColorId('indigo');
                    }
                  }}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                    title === preset
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 여름방학, 학부모 상담주간"
              required
              autoFocus
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                시작 날짜
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                종료 날짜
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              구분 선 색상
            </label>
            <div className="flex items-center gap-2">
              {(Object.keys(PERIOD_PALETTE) as PeriodColorId[]).map((cid) => {
                const p = PERIOD_PALETTE[cid];
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setColorId(cid)}
                    title={p.name}
                    className={`w-7 h-7 rounded-lg border transition-transform cursor-pointer ${
                      colorId === cid
                        ? 'scale-110 ring-2 ring-offset-1 ring-slate-900 border-white'
                        : 'border-black/10 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: p.barBg }}
                  />
                );
              })}
            </div>
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={excludeFromClasses}
              onChange={(e) => setExcludeFromClasses(e.target.checked)}
              className="mt-0.5 accent-rose-600 rounded cursor-pointer"
            />
            <div className="leading-relaxed">
              <span className="font-semibold text-slate-900 block">
                이 기간은 휴강 처리 (4주 수업에서 제외)
              </span>
              <span className="text-[11px] text-slate-500">
                체크하면 방학·휴원 기간으로 간주해 해당 날짜의 4주 형광펜 표시를 숨깁니다.
              </span>
            </div>
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              메모 (선택)
            </label>
            <input
              type="text"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="예: 보강 일정 추후 안내"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
            />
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
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              기간 저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
