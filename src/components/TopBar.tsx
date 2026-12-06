import React from 'react';
import { CalendarPlus, Download, Printer, Wand2 } from 'lucide-react';

interface TopBarProps {
  onOpenAutoFill: () => void;
  onOpenPeriodModal: () => void;
  onOpenBackupModal: () => void;
  onPrint: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenAutoFill,
  onOpenPeriodModal,
  onOpenBackupModal,
  onPrint,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center shrink-0">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            연간 학원 플래너
          </span>
        </div>

        {/* Zone 2: Concise Single-line Action Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={onOpenAutoFill}
            className="inline-flex items-center gap-1.5 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            <span>4주 자동 채우기</span>
          </button>
          <button
            type="button"
            onClick={onOpenBackupModal}
            className="inline-flex items-center gap-1.5 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>저장 · 백업</span>
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>포스터 인쇄</span>
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAutoFill}
            className="md:hidden px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            4주 자동
          </button>
          <button
            type="button"
            onClick={onOpenPeriodModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>기간 일정 추가</span>
          </button>
        </div>
      </div>
    </header>
  );
};
