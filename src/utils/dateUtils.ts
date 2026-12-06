import { getHolidayInfo } from '../data/koreanHolidays';
import {
  CalendarStore,
  CycleColorId,
  CycleDefinition,
  CyclePaletteColor,
  PeriodColorId,
  PeriodSchedule,
} from '../types/calendar';

export const MONTH_ENGLISH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAY_SHORT_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export const WEEKDAY_SHORT_KO = ['일', '월', '화', '수', '목', '금', '토'];

// Highlighter palette matching real translucent marker pens on paper
export const CYCLE_PALETTE: CyclePaletteColor[] = [
  {
    id: 'lime',
    name: '라임 형광',
    bgHex: '#DCF998',
    borderHex: '#84CC16',
    textHex: '#365314',
    swatchHex: '#BEF264',
  },
  {
    id: 'sky',
    name: '스카이 블루',
    bgHex: '#BAE6FD',
    borderHex: '#0EA5E9',
    textHex: '#0C4A6E',
    swatchHex: '#7DD3FC',
  },
  {
    id: 'amber',
    name: '망고 옐로우',
    bgHex: '#FDE68A',
    borderHex: '#F59E0B',
    textHex: '#78350F',
    swatchHex: '#FCD34D',
  },
  {
    id: 'coral',
    name: '코랄 핑크',
    bgHex: '#FECDD3',
    borderHex: '#F43F5E',
    textHex: '#881337',
    swatchHex: '#FDA4AF',
  },
  {
    id: 'lavender',
    name: '라벤더',
    bgHex: '#DDD6FE',
    borderHex: '#8B5CF6',
    textHex: '#4C1D95',
    swatchHex: '#C4B5FD',
  },
  {
    id: 'mint',
    name: '민트 그린',
    bgHex: '#A7F3D0',
    borderHex: '#10B981',
    textHex: '#064E3B',
    swatchHex: '#6EE7B7',
  },
];

export const DEFAULT_CYCLE_SEQUENCE: CycleColorId[] = ['lime', 'sky', 'amber'];

export const PERIOD_PALETTE: Record<
  PeriodColorId,
  { name: string; barBg: string; barBorder: string; text: string; pillBg: string }
> = {
  rose: {
    name: '로즈 레드',
    barBg: '#E11D48',
    barBorder: '#BE123C',
    text: '#9F1239',
    pillBg: '#FFF1F2',
  },
  indigo: {
    name: '인디고',
    barBg: '#4F46E5',
    barBorder: '#4338CA',
    text: '#3730A3',
    pillBg: '#EEF2FF',
  },
  emerald: {
    name: '에메랄드',
    barBg: '#059669',
    barBorder: '#047857',
    text: '#065F46',
    pillBg: '#ECFDF5',
  },
  orange: {
    name: '오렌지',
    barBg: '#EA580C',
    barBorder: '#C2410C',
    text: '#9A3412',
    pillBg: '#FFF7ED',
  },
  violet: {
    name: '바이올렛',
    barBg: '#7C3AED',
    barBorder: '#6D28D9',
    text: '#5B21B6',
    pillBg: '#F5F3FF',
  },
  slate: {
    name: '슬레이트',
    barBg: '#475569',
    barBorder: '#334155',
    text: '#1E293B',
    pillBg: '#F1F5F9',
  },
};

export function getCycleColor(colorId: CycleColorId): CyclePaletteColor {
  return CYCLE_PALETTE.find((c) => c.id === colorId) ?? CYCLE_PALETTE[0];
}

export function formatDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr: string, days: number): string {
  const d = parseDateStr(dateStr);
  d.setDate(d.getDate() + days);
  return formatDateStr(d);
}

export function formatKoreanDateShort(dateStr: string): string {
  const d = parseDateStr(dateStr);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const wd = WEEKDAY_SHORT_KO[d.getDay()];
  return `${m}/${day}(${wd})`;
}

export interface MonthWeekCell {
  dateStr: string | null; // null for empty padding cells before 1st or after last day
  dayNumber: number | null;
  dayOfWeek: number; // 0..6
}

export interface MonthWeekRow {
  weekKey: string; // YYYY-MM-DD of the Sunday of this week row
  cells: MonthWeekCell[];
}

export function getMonthWeekRows(year: number, monthIndex: number): MonthWeekRow[] {
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  const startOffset = firstDay.getDay(); // 0 (Sun) .. 6 (Sat)
  const totalDays = lastDay.getDate();

  const rows: MonthWeekRow[] = [];
  let currentDay = 1 - startOffset;

  while (currentDay <= totalDays) {
    const sundayDate = new Date(year, monthIndex, currentDay);
    const weekKey = formatDateStr(sundayDate);
    const cells: MonthWeekCell[] = [];

    for (let wd = 0; wd < 7; wd++) {
      const dayNum = currentDay + wd;
      if (dayNum < 1 || dayNum > totalDays) {
        cells.push({
          dateStr: null,
          dayNumber: null,
          dayOfWeek: wd,
        });
      } else {
        const d = new Date(year, monthIndex, dayNum);
        cells.push({
          dateStr: formatDateStr(d),
          dayNumber: dayNum,
          dayOfWeek: wd,
        });
      }
    }

    rows.push({ weekKey, cells });
    currentDay += 7;
  }

  return rows;
}

/**
 * Returns the 7 date strings (Sun..Sat) for the week containing `dateStr`.
 */
export function getWeekDatesForDate(dateStr: string): string[] {
  const d = parseDateStr(dateStr);
  const sunday = new Date(d);
  sunday.setDate(d.getDate() - d.getDay());
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(sunday);
    cur.setDate(sunday.getDate() + i);
    dates.push(formatDateStr(cur));
  }
  return dates;
}

export function normalizeRange(a: string, b: string): [string, string] {
  return a <= b ? [a, b] : [b, a];
}

export interface AutoFillOptions {
  year: number;
  startDate: string; // YYYY-MM-DD (will align to its week's Sunday)
  classDays: number[];
  skipHolidayWeeks: boolean; // Skip week if it contains major multi-day holiday (설날/추석) or >=2 holidays
  skipSinglePublicHolidays: boolean; // Do not paint individual public holidays
  skipVacationPeriods: boolean; // Respect periods with excludeFromClasses=true
  colorSequence: CycleColorId[];
  cyclesToGenerate?: number; // default 13 (covers a full year)
}

export function generateFourWeekCycles(
  options: AutoFillOptions,
  periods: PeriodSchedule[]
): {
  cycles: CycleDefinition[];
  dateCycleMap: Record<string, string>;
} {
  const {
    year,
    startDate,
    classDays,
    skipHolidayWeeks,
    skipSinglePublicHolidays,
    skipVacationPeriods,
    colorSequence,
    cyclesToGenerate = 13,
  } = options;

  const paletteSeq = colorSequence.length > 0 ? colorSequence : DEFAULT_CYCLE_SEQUENCE;
  const cycles: CycleDefinition[] = [];
  const dateCycleMap: Record<string, string> = {};

  // Align to the Sunday of startDate's week
  const startD = parseDateStr(startDate);
  const currentSunday = new Date(startD);
  currentSunday.setDate(startD.getDate() - startD.getDay());

  const endYearLimit = new Date(year + 1, 0, 10);

  let cycleOrder = 1;
  let weeksInCurrentCycle = 0;
  let activeCycleId = `cycle-${year}-${cycleOrder}`;

  const ensureCycle = (order: number) => {
    const existing = cycles.find((c) => c.order === order);
    if (existing) return existing;
    const colorId = paletteSeq[(order - 1) % paletteSeq.length];
    const created: CycleDefinition = {
      id: `cycle-${year}-${order}`,
      order,
      label: order <= 12 ? `${order}월 수업` : `${order}회차`,
      colorId,
    };
    cycles.push(created);
    return created;
  };

  while (currentSunday <= endYearLimit && cycleOrder <= cyclesToGenerate) {
    const weekDates: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(currentSunday);
      d.setDate(currentSunday.getDate() + i);
      weekDates.push(formatDateStr(d));
    }

    // Check if any class day in this week falls inside the target year (or extends slightly at year boundary)
    const activeClassDates = weekDates.filter((ds) => {
      const wd = parseDateStr(ds).getDay();
      if (!classDays.includes(wd)) return false;
      if (skipSinglePublicHolidays && getHolidayInfo(ds)?.isPublicHoliday) {
        return false;
      }
      if (skipVacationPeriods) {
        const blocked = periods.some(
          (p) => p.excludeFromClasses && ds >= p.startDate && ds <= p.endDate
        );
        if (blocked) return false;
      }
      return true;
    });

    // Determine whether to skip the entire week (e.g. 설날 / 추석 week or entire week blocked)
    const holidayCountInClassDays = weekDates.filter((ds) => {
      const wd = parseDateStr(ds).getDay();
      return classDays.includes(wd) && getHolidayInfo(ds)?.isPublicHoliday;
    }).length;

    const shouldSkipWholeWeek =
      activeClassDates.length === 0 || (skipHolidayWeeks && holidayCountInClassDays >= 2);

    if (!shouldSkipWholeWeek) {
      const cycleDef = ensureCycle(cycleOrder);
      activeCycleId = cycleDef.id;
      for (const ds of activeClassDates) {
        if (parseDateStr(ds).getFullYear() === year) {
          dateCycleMap[ds] = activeCycleId;
        }
      }

      weeksInCurrentCycle += 1;
      if (weeksInCurrentCycle >= 4) {
        weeksInCurrentCycle = 0;
        cycleOrder += 1;
      }
    }

    currentSunday.setDate(currentSunday.getDate() + 7);
  }

  return { cycles, dateCycleMap };
}

export function getFirstMondayOfYear(year: number): string {
  const d = new Date(year, 0, 1);
  while (d.getDay() !== 1) {
    d.setDate(d.getDate() + 1);
  }
  return formatDateStr(d);
}

export function getDefaultPlanningYear(): number {
  const now = new Date();
  // From November onward, default new setups to the upcoming year
  return now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
}

export function createDefaultCyclesForYear(year: number): CycleDefinition[] {
  return Array.from({ length: 12 }, (_, idx) => {
    const monthNum = idx + 1;
    return {
      id: `cycle-${year}-${monthNum}`,
      order: monthNum,
      label: `${monthNum}월 수업`,
      colorId: DEFAULT_CYCLE_SEQUENCE[idx % DEFAULT_CYCLE_SEQUENCE.length],
    };
  });
}

export function createInitialStoreForYear(year: number): CalendarStore {
  const firstMonday = getFirstMondayOfYear(year);
  const periods: PeriodSchedule[] = [
    {
      id: `period-${year}-summer`,
      title: '여름방학 특강/휴원',
      startDate: `${year}-08-03`,
      endDate: `${year}-08-07`,
      colorId: 'rose',
      excludeFromClasses: true,
      memo: '학원 하계 휴원 및 특강 주간',
    },
    {
      id: `period-${year}-counseling`,
      title: '학부모 상담주간',
      startDate: `${year}-09-14`,
      endDate: `${year}-09-18`,
      colorId: 'indigo',
      excludeFromClasses: false,
      memo: '2학기 개별 학습 상담 진행',
    },
  ];

  const { cycles, dateCycleMap } = generateFourWeekCycles(
    {
      year,
      startDate: firstMonday,
      classDays: [1, 2, 3, 4, 5],
      skipHolidayWeeks: true,
      skipSinglePublicHolidays: false,
      skipVacationPeriods: true,
      colorSequence: ['lime', 'sky', 'amber'],
      cyclesToGenerate: 12,
    },
    periods
  );

  return {
    year,
    classDays: [1, 2, 3, 4, 5],
    cycles,
    cyclesByYear: {
      [year]: cycles,
    },
    dateCycleMap,
    daySchedules: {},
    periods,
    yearMemos: {
      [year]: `${year}년 4주 단위 수업 배정 · 공휴일 연휴 및 방학 반영`,
    },
    stickyNotes: {},
    labelFontSizePt: 6,
    yearColor: '#1E40AF',
  };
}

export function createEmptyStore(year: number): CalendarStore {
  const cycles = createDefaultCyclesForYear(year);
  return {
    year,
    classDays: [1, 2, 3, 4, 5],
    cycles,
    cyclesByYear: {
      [year]: cycles,
    },
    dateCycleMap: {},
    daySchedules: {},
    periods: [],
    yearMemos: {},
    stickyNotes: {},
    labelFontSizePt: 6,
    yearColor: '#1E40AF',
  };
}
