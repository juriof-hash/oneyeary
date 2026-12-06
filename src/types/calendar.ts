export type ToolMode = 'inspect' | 'paint-cycle' | 'range' | 'eraser';

export type CycleColorId = 'lime' | 'sky' | 'amber' | 'coral' | 'lavender' | 'mint';

export interface CyclePaletteColor {
  id: CycleColorId;
  name: string;
  bgHex: string;
  borderHex: string;
  textHex: string;
  swatchHex: string;
}

export interface CycleDefinition {
  id: string;
  order: number; // 1, 2, 3... (e.g. 1회차, 2회차)
  label: string; // e.g. "1월 수업(4주)" or "1회차"
  colorId: CycleColorId;
}

export type DayMarkerStyle = 'label' | 'none' | 'circle' | 'star' | 'off';

export interface DaySchedule {
  date: string; // YYYY-MM-DD
  title: string;
  time?: string;
  memo?: string;
  marker: DayMarkerStyle; // 'circle' draws hand-ring around date, 'off' marks 휴강
  color?: string; // hex color for ring/dot
}

export type PeriodColorId = 'rose' | 'indigo' | 'emerald' | 'orange' | 'slate' | 'violet';

export interface PeriodSchedule {
  id: string;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  colorId: PeriodColorId;
  excludeFromClasses: boolean; // If true, skips/hides 4-week highlighter on these days
  memo?: string;
}

export interface CalendarStore {
  year: number;
  classDays: number[]; // 0=Sun..6=Sat, default [1,2,3,4,5]
  cycles: CycleDefinition[];
  cyclesByYear?: Record<number, CycleDefinition[]>;
  // Map of date string (YYYY-MM-DD) -> cycleId
  dateCycleMap: Record<string, string>;
  // Map of date string (YYYY-MM-DD) -> DaySchedule
  daySchedules: Record<string, DaySchedule>;
  // List of multi-day periods (e.g. 방학, 상담주간)
  periods: PeriodSchedule[];
  // Year-keyed top poster memo
  yearMemos: Record<number, string>;
  // Sticky scratchpad note
  stickyNotes: Record<number, string>;
  // Calendar sub-label font size in pt (0.5pt steps, default 6.0)
  labelFontSizePt?: number;
  // Year heading color hex (default #1E40AF)
  yearColor?: string;
}
