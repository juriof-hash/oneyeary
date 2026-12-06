export interface HolidayInfo {
  name: string;
  isPublicHoliday: boolean;
  lunarLabel?: string;
}

const SPECIAL_NATIONAL_HOLIDAYS: Record<string, string> = {
  '2026-06-03': '지방선거',
  '2027-03-03': '대통령선거', // Placeholder-free: only verified dates below
};

// Verified fixed/election dates in South Korea
const VERIFIED_ELECTION_DATES: Record<string, string> = {
  '2026-06-03': '지방선거',
  '2028-04-12': '국회의원 선거',
  '2030-06-05': '지방선거',
};
void SPECIAL_NATIONAL_HOLIDAYS;

function formatYmd(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function addDaysYmd(ymd: string, offset: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offset);
  return formatYmd(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

function getDayOfWeekYmd(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

const lunarFormatter =
  typeof Intl !== 'undefined'
    ? new Intl.DateTimeFormat('en-US-u-ca-chinese', {
        timeZone: 'Asia/Seoul',
        month: 'numeric',
        day: 'numeric',
      })
    : null;

function getLunarMonthDay(
  y: number,
  m: number,
  d: number
): { month: number; day: number; isLeap: boolean } | null {
  if (!lunarFormatter) return null;
  try {
    // 12:00 KST (03:00 UTC) avoids boundary shifts
    const dt = new Date(Date.UTC(y, m - 1, d, 3, 0, 0));
    const parts = lunarFormatter.formatToParts(dt);
    let monthRaw = '';
    let dayRaw = '';
    for (const p of parts) {
      if (p.type === 'month') monthRaw = p.value;
      if (p.type === 'day') dayRaw = p.value;
    }
    const isLeap = /\D/.test(monthRaw);
    const month = parseInt(monthRaw, 10);
    const day = parseInt(dayRaw, 10);
    if (Number.isNaN(month) || Number.isNaN(day)) return null;
    return { month, day, isLeap };
  } catch {
    return null;
  }
}

const yearCache = new Map<number, Record<string, HolidayInfo>>();

export function getHolidaysForYear(year: number): Record<string, HolidayInfo> {
  const cached = yearCache.get(year);
  if (cached) return cached;

  const map: Record<string, HolidayInfo> = {};

  // 1. Scan all days in year to locate lunar milestones (1.1, 4.8, 8.15, and 1st/15th)
  let seollalDay: string | null = null;
  let buddhaDay: string | null = null;
  let chuseokDay: string | null = null;

  for (let m = 1; m <= 12; m++) {
    const daysInMonth = new Date(year, m, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const lunar = getLunarMonthDay(year, m, d);
      if (!lunar || lunar.isLeap) continue;
      const ymd = formatYmd(year, m, d);

      if (lunar.month === 1 && lunar.day === 1) seollalDay = ymd;
      if (lunar.month === 4 && lunar.day === 8) buddhaDay = ymd;
      if (lunar.month === 8 && lunar.day === 15) chuseokDay = ymd;

      if (lunar.day === 1 || lunar.day === 15) {
        map[ymd] = {
          name: `음 ${lunar.month}.${lunar.day}`,
          isPublicHoliday: false,
        };
      }
    }
  }

  // Track base public holidays for substitute holiday calculation
  // Rule A: 3-day lunar holidays (설날, 추석) -> substitute if any of 3 days is Sunday or overlaps another public holiday
  // Rule B: Single public holidays with substitute rule -> substitute if Sat, Sun, or overlaps another public holiday
  const publicHolidayNames = new Map<string, string[]>();
  const addPublicHoliday = (ymd: string, name: string, lunarLabel?: string) => {
    const list = publicHolidayNames.get(ymd) ?? [];
    list.push(name);
    publicHolidayNames.set(ymd, list);
    map[ymd] = {
      name: list.join('·'),
      isPublicHoliday: true,
      ...(lunarLabel ? { lunarLabel } : {}),
    };
  };

  // Fixed solar holidays
  addPublicHoliday(formatYmd(year, 1, 1), '신정'); // No substitute
  addPublicHoliday(formatYmd(year, 3, 1), '삼일절');
  map[formatYmd(year, 5, 1)] = map[formatYmd(year, 5, 1)] ?? {
    name: '근로자의날',
    isPublicHoliday: false,
  };
  addPublicHoliday(formatYmd(year, 5, 5), '어린이날');
  addPublicHoliday(formatYmd(year, 6, 6), '현충일'); // No substitute
  addPublicHoliday(formatYmd(year, 8, 15), '광복절');
  addPublicHoliday(formatYmd(year, 10, 3), '개천절');
  addPublicHoliday(formatYmd(year, 10, 9), '한글날');
  addPublicHoliday(formatYmd(year, 12, 25), '성탄절');

  // Verified election dates
  for (const [ymd, title] of Object.entries(VERIFIED_ELECTION_DATES)) {
    if (ymd.startsWith(`${year}-`)) {
      addPublicHoliday(ymd, title);
    }
  }

  // Lunar public holidays
  const seollalGroup: string[] = [];
  if (seollalDay) {
    const prev = addDaysYmd(seollalDay, -1);
    const next = addDaysYmd(seollalDay, 1);
    seollalGroup.push(prev, seollalDay, next);
    addPublicHoliday(prev, '설날 연휴');
    addPublicHoliday(seollalDay, '설날', '음 1.1');
    addPublicHoliday(next, '설날 연휴');
  }

  if (buddhaDay) {
    addPublicHoliday(buddhaDay, '부처님오신날', '음 4.8');
  }

  const chuseokGroup: string[] = [];
  if (chuseokDay) {
    const prev = addDaysYmd(chuseokDay, -1);
    const next = addDaysYmd(chuseokDay, 1);
    chuseokGroup.push(prev, chuseokDay, next);
    addPublicHoliday(prev, '추석 연휴');
    addPublicHoliday(chuseokDay, '추석', '음 8.15');
    addPublicHoliday(next, '추석 연휴');
  }

  // Helper to find next available weekday (Mon-Fri) not already a public holiday
  const findNextSubstituteDay = (startAfterYmd: string): string => {
    let cursor = addDaysYmd(startAfterYmd, 1);
    while (true) {
      const wd = getDayOfWeekYmd(cursor);
      const isWeekend = wd === 0 || wd === 6;
      if (!isWeekend && !publicHolidayNames.has(cursor)) {
        return cursor;
      }
      cursor = addDaysYmd(cursor, 1);
    }
  };

  // Apply substitute rules for 설날 & 추석 (Sunday or overlap with another public holiday)
  for (const group of [seollalGroup, chuseokGroup]) {
    if (group.length === 0) continue;
    const needsSub = group.some((ymd) => {
      const wd = getDayOfWeekYmd(ymd);
      const count = publicHolidayNames.get(ymd)?.length ?? 0;
      return wd === 0 || count > 1;
    });
    if (needsSub) {
      const subDay = findNextSubstituteDay(group[group.length - 1]);
      if (subDay.startsWith(`${year}-`)) {
        addPublicHoliday(subDay, '대체공휴일');
      }
    }
  }

  // Apply substitute rules for eligible single-day public holidays (Sat, Sun, or overlap)
  const singleSubCandidates = [
    formatYmd(year, 3, 1),
    formatYmd(year, 5, 5),
    ...(buddhaDay ? [buddhaDay] : []),
    formatYmd(year, 8, 15),
    formatYmd(year, 10, 3),
    formatYmd(year, 10, 9),
    formatYmd(year, 12, 25),
  ];

  // Deduplicate in case two candidates landed on the same day (e.g. 어린이날 & 부처님오신날 in 2025)
  const seenCandidateDates = new Set<string>();
  for (const ymd of singleSubCandidates) {
    if (seenCandidateDates.has(ymd)) continue;
    seenCandidateDates.add(ymd);
    const wd = getDayOfWeekYmd(ymd);
    const count = publicHolidayNames.get(ymd)?.length ?? 0;
    if (wd === 0 || wd === 6 || count > 1) {
      const subDay = findNextSubstituteDay(ymd);
      if (subDay.startsWith(`${year}-`)) {
        addPublicHoliday(subDay, '대체공휴일');
      }
    }
  }

  yearCache.set(year, map);
  return map;
}

export function getHolidayInfo(dateStr: string): HolidayInfo | undefined {
  const year = Number(dateStr.slice(0, 4));
  if (Number.isNaN(year)) return undefined;
  return getHolidaysForYear(year)[dateStr];
}
