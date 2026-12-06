import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { CalendarStore } from '../types/calendar';

interface BackupModalProps {
  store: CalendarStore;
  onClose: () => void;
  onImport: (imported: CalendarStore) => void;
  onResetToSample: () => void;
  onClearAll: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  store,
  onClose,
  onImport,
  onResetToSample,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `academy-calendar-${store.year}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as CalendarStore;
        if (
          typeof parsed.year !== 'number' ||
          !Array.isArray(parsed.cycles) ||
          typeof parsed.dateCycleMap !== 'object'
        ) {
          setErrorMsg('올바른 달력 백업 JSON 파일이 아닙니다.');
          return;
        }
        onImport(parsed);
        onClose();
      } catch {
        setErrorMsg('파일을 읽는 중 오류가 발생했습니다.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="font-display text-base font-bold text-slate-900">
            데이터 저장 · 백업 · 초기화
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3">
          <p className="text-xs text-slate-500 leading-relaxed">
            모든 일정은 현재 브라우저에 자동 저장됩니다. 다른 PC나 기기에서도 이어서 쓰려면 JSON 백업 파일을 저장해 두세요.
          </p>

          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-between w-full px-4 py-3 text-left text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            <div>
              <div className="text-slate-900">백업 파일 다운로드 (.json)</div>
              <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                4주 수업 색칠, 날짜 메모, 기간 일정을 모두 파일로 저장
              </div>
            </div>
            <Download className="w-4 h-4 text-blue-700 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-between w-full px-4 py-3 text-left text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            <div>
              <div className="text-slate-900">백업 파일 불러오기</div>
              <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                저장해 둔 .json 파일로 달력 복원
              </div>
            </div>
            <Upload className="w-4 h-4 text-slate-600 shrink-0" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          {errorMsg && (
            <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {errorMsg}
            </div>
          )}

          <div className="pt-3 mt-1 border-t border-slate-100 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                onResetToSample();
                onClose();
              }}
              className="flex items-center gap-2 w-full px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{store.year}년 기본 4주 예시 스케줄 다시 불러오기</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-2 w-full px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>모든 색칠과 일정 비우고 새로 시작</span>
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                <span className="text-xs font-semibold text-rose-700">
                  정말 모두 비울까요?
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1 text-xs text-slate-600 bg-white border border-slate-200 rounded-md cursor-pointer"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      onClose();
                    }}
                    className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 rounded-md cursor-pointer"
                  >
                    전체 비우기
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
