import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AutoFillModal } from './components/AutoFillModal';
import { BackupModal } from './components/BackupModal';
import { PeriodModal } from './components/PeriodModal';
import { SidePanel, SideTab } from './components/SidePanel';
import { Toolbar } from './components/Toolbar';
import { TopBar } from './components/TopBar';
import { YearPoster } from './components/YearPoster';
import {
  CalendarStore,
  CycleColorId,
  CycleDefinition,
  DaySchedule,
  PeriodSchedule,
  ToolMode,
} from './types/calendar';
import {
  createDefaultCyclesForYear,
  createEmptyStore,
  createInitialStoreForYear,
  DEFAULT_CYCLE_SEQUENCE,
  formatDateStr,
  generateFourWeekCycles,
  getDefaultPlanningYear,
  getFirstMondayOfYear,
  getWeekDatesForDate,
  normalizeRange,
  parseDateStr,
} from './utils/dateUtils';

const STORAGE_KEY = 'academy_year_calendar_v1';

function normalizeCycleLabels(cycles: CycleDefinition[]): CycleDefinition[] {
  return cycles.map((c) =>
    c.order >= 1 && c.order <= 12 && c.label === `${c.order}회차`
      ? { ...c, label: `${c.order}월 수업` }
      : c
  );
}

function normalizeStore(parsed: CalendarStore): CalendarStore {
  const normalizedCycles = normalizeCycleLabels(parsed.cycles);
  const normalizedByYear: Record<number, CycleDefinition[]> = {
    ...(parsed.cyclesByYear ?? {}),
  };
  for (const [yr, list] of Object.entries(normalizedByYear)) {
    if (Array.isArray(list)) {
      normalizedByYear[Number(yr)] = normalizeCycleLabels(list);
    }
  }
  if (!normalizedByYear[parsed.year]) {
    normalizedByYear[parsed.year] = normalizedCycles;
  }
  return {
    ...parsed,
    cycles: normalizedCycles,
    cyclesByYear: normalizedByYear,
    daySchedules: parsed.daySchedules ?? {},
    periods: Array.isArray(parsed.periods) ? parsed.periods : [],
    yearMemos: parsed.yearMemos ?? {},
    stickyNotes: parsed.stickyNotes ?? {},
  };
}

function loadInitialStore(): CalendarStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CalendarStore;
      if (parsed && typeof parsed.year === 'number' && Array.isArray(parsed.cycles)) {
        return normalizeStore(parsed);
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return createInitialStoreForYear(getDefaultPlanningYear());
}

function countWeeksForCycle(
  dateCycleMap: Record<string, string>,
  cycleId: string,
  year: number
): number {
  const weekSet = new Set<string>();
  for (const [ds, cid] of Object.entries(dateCycleMap)) {
    if (cid !== cycleId || !ds.startsWith(`${year}-`)) continue;
    const d = parseDateStr(ds);
    const sun = new Date(d);
    sun.setDate(d.getDate() - d.getDay());
    weekSet.add(formatDateStr(sun));
  }
  return weekSet.size;
}

export default function App() {
  const [store, setStore] = useState<CalendarStore>(loadInitialStore);
  const [toolMode, setToolMode] = useState<ToolMode>('inspect');
  const [paintUnit, setPaintUnit] = useState<'week' | 'day'>('week');
  const [activeCycleId, setActiveCycleId] = useState<string>(
    () => store.cycles[0]?.id ?? `cycle-${store.year}-1`
  );
  const [autoAdvanceCycle, setAutoAdvanceCycle] = useState<boolean>(true);

  const [selectedDate, setSelectedDate] = useState<string | null>(() =>
    getFirstMondayOfYear(store.year)
  );
  const [sideTab, setSideTab] = useState<SideTab>('day');

  const [rangeAnchor, setRangeAnchor] = useState<string | null>(null);
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const [isDraggingPaint, setIsDraggingPaint] = useState(false);

  // Track painted weeks in current drag gesture so we don't double-count the same week
  const paintedWeeksInDragRef = useRef<Set<string>>(new Set());
  const activeCycleRef = useRef<string>(activeCycleId);
  activeCycleRef.current = activeCycleId;

  // Modals
  const [showAutoFillModal, setShowAutoFillModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [periodModalState, setPeriodModalState] = useState<{
    open: boolean;
    editing?: PeriodSchedule | null;
    startDate?: string;
    endDate?: string;
  }>({ open: false });

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota errors
    }
  }, [store]);

  // Ensure activeCycleId always points to an existing cycle
  useEffect(() => {
    if (!store.cycles.some((c) => c.id === activeCycleId) && store.cycles[0]) {
      setActiveCycleId(store.cycles[0].id);
    }
  }, [store.cycles, activeCycleId]);

  // Global mouseup to end drag painting & Escape to cancel range anchor
  useEffect(() => {
    const handleMouseUp = () => {
      setIsDraggingPaint(false);
      paintedWeeksInDragRef.current.clear();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRangeAnchor(null);
      }
    };
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleYearChange = (newYear: number) => {
    setStore((prev) => {
      const savedCurrentByYear = {
        ...(prev.cyclesByYear ?? {}),
        [prev.year]: prev.cycles,
      };
      const nextCycles =
        savedCurrentByYear[newYear] ?? createDefaultCyclesForYear(newYear);
      return {
        ...prev,
        year: newYear,
        cycles: nextCycles,
        cyclesByYear: {
          ...savedCurrentByYear,
          [newYear]: nextCycles,
        },
      };
    });
    setSelectedDate(getFirstMondayOfYear(newYear));
    setRangeAnchor(null);
  };

  const handleToggleClassDay = (dayIndex: number) => {
    setStore((prev) => {
      const exists = prev.classDays.includes(dayIndex);
      const next = exists
        ? prev.classDays.filter((d) => d !== dayIndex)
        : [...prev.classDays, dayIndex].sort((a, b) => a - b);
      return { ...prev, classDays: next };
    });
  };

  const handleAddNewCycle = useCallback(() => {
    const nextOrder =
      store.cycles.reduce((max, c) => Math.max(max, c.order), 0) + 1;
    const nextColor: CycleColorId =
      DEFAULT_CYCLE_SEQUENCE[(nextOrder - 1) % DEFAULT_CYCLE_SEQUENCE.length];
    const newCycle: CycleDefinition = {
      id: `cycle-${store.year}-${Date.now()}`,
      order: nextOrder,
      label: nextOrder <= 12 ? `${nextOrder}월 수업` : `${nextOrder}회차`,
      colorId: nextColor,
    };
    setStore((prev) => {
      const nextCycles = [...prev.cycles, newCycle];
      return {
        ...prev,
        cycles: nextCycles,
        cyclesByYear: {
          ...(prev.cyclesByYear ?? {}),
          [prev.year]: nextCycles,
        },
      };
    });
    setActiveCycleId(newCycle.id);
    return newCycle;
  }, [store.cycles, store.year]);

  const paintWeekAtDate = useCallback(
    (anyDateInWeek: string) => {
      const weekDates = getWeekDatesForDate(anyDateInWeek);
      const weekKey = weekDates[0];
      if (paintedWeeksInDragRef.current.has(weekKey)) return;
      paintedWeeksInDragRef.current.add(weekKey);

      if (toolMode === 'eraser') {
        setStore((prev) => {
          const nextMap = { ...prev.dateCycleMap };
          for (const ds of weekDates) {
            delete nextMap[ds];
          }
          return { ...prev, dateCycleMap: nextMap };
        });
        return;
      }

      if (toolMode === 'paint-cycle') {
        setStore((prev) => {
          const currentCycleId = activeCycleRef.current;
          const nextMap = { ...prev.dateCycleMap };
          const targetDates = weekDates.filter((ds) => {
            const d = parseDateStr(ds);
            return d.getFullYear() === prev.year && prev.classDays.includes(d.getDay());
          });

          if (targetDates.length === 0) return prev;

          // Toggle off if clicking a single week that is already completely painted with the same cycle (only on initial click, not drag)
          const allAlreadyThisCycle =
            paintedWeeksInDragRef.current.size === 1 &&
            targetDates.every((ds) => nextMap[ds] === currentCycleId);

          if (allAlreadyThisCycle) {
            for (const ds of targetDates) {
              delete nextMap[ds];
            }
            return { ...prev, dateCycleMap: nextMap };
          }

          for (const ds of targetDates) {
            nextMap[ds] = currentCycleId;
          }

          let nextCycles = prev.cycles;
          if (autoAdvanceCycle) {
            const weeksFilled = countWeeksForCycle(nextMap, currentCycleId, prev.year);
            if (weeksFilled >= 4) {
              const curIdx = prev.cycles.findIndex((c) => c.id === currentCycleId);
              if (curIdx >= 0 && curIdx < prev.cycles.length - 1) {
                const nextId = prev.cycles[curIdx + 1].id;
                activeCycleRef.current = nextId;
                setActiveCycleId(nextId);
              } else {
                const nextOrder =
                  prev.cycles.reduce((max, c) => Math.max(max, c.order), 0) + 1;
                const nextColor =
                  DEFAULT_CYCLE_SEQUENCE[(nextOrder - 1) % DEFAULT_CYCLE_SEQUENCE.length];
                const created: CycleDefinition = {
                  id: `cycle-${prev.year}-${nextOrder}-${Date.now()}`,
                  order: nextOrder,
                  label: nextOrder <= 12 ? `${nextOrder}월 수업` : `${nextOrder}회차`,
                  colorId: nextColor,
                };
                nextCycles = [...prev.cycles, created];
                activeCycleRef.current = created.id;
                setActiveCycleId(created.id);
              }
            }
          }

          return {
            ...prev,
            cycles: nextCycles,
            cyclesByYear: {
              ...(prev.cyclesByYear ?? {}),
              [prev.year]: nextCycles,
            },
            dateCycleMap: nextMap,
          };
        });
      }
    },
    [toolMode, autoAdvanceCycle]
  );

  const paintSingleDay = useCallback(
    (dateStr: string, isInitialClick: boolean) => {
      if (toolMode === 'eraser') {
        setStore((prev) => {
          if (!prev.dateCycleMap[dateStr]) return prev;
          const nextMap = { ...prev.dateCycleMap };
          delete nextMap[dateStr];
          return { ...prev, dateCycleMap: nextMap };
        });
        return;
      }

      if (toolMode === 'paint-cycle') {
        setStore((prev) => {
          const nextMap = { ...prev.dateCycleMap };
          const currentCycleId = activeCycleRef.current;
          if (isInitialClick && nextMap[dateStr] === currentCycleId) {
            delete nextMap[dateStr];
          } else {
            nextMap[dateStr] = currentCycleId;
          }
          return { ...prev, dateCycleMap: nextMap };
        });
      }
    },
    [toolMode]
  );

  const handleWeekRowMouseDown = (weekAnyDateStr: string, e: React.MouseEvent) => {
    e.preventDefault();
    paintedWeeksInDragRef.current.clear();
    setIsDraggingPaint(true);
    paintWeekAtDate(weekAnyDateStr);
  };

  const handleWeekRowMouseEnter = (weekAnyDateStr: string) => {
    if (!isDraggingPaint) return;
    paintWeekAtDate(weekAnyDateStr);
  };

  const handleCellMouseDown = (dateStr: string, e: React.MouseEvent) => {
    if (toolMode === 'inspect') {
      setSelectedDate(dateStr);
      setSideTab('day');
      return;
    }

    if (toolMode === 'range') {
      e.preventDefault();
      if (!rangeAnchor) {
        setRangeAnchor(dateStr);
      } else {
        const [start, end] = normalizeRange(rangeAnchor, dateStr);
        setRangeAnchor(null);
        setPeriodModalState({
          open: true,
          editing: null,
          startDate: start,
          endDate: end,
        });
      }
      return;
    }

    if ((toolMode === 'paint-cycle' || toolMode === 'eraser') && paintUnit === 'day') {
      e.preventDefault();
      setIsDraggingPaint(true);
      paintSingleDay(dateStr, true);
    }
  };

  const handleCellMouseEnter = (dateStr: string) => {
    setHoverDate(dateStr);
    if (
      isDraggingPaint &&
      (toolMode === 'paint-cycle' || toolMode === 'eraser') &&
      paintUnit === 'day'
    ) {
      paintSingleDay(dateStr, false);
    }
  };

  const handleAutoFillApply = (config: {
    startDate: string;
    classDays: number[];
    skipHolidayWeeks: boolean;
    skipSinglePublicHolidays: boolean;
    skipVacationPeriods: boolean;
    colorSequence: CycleColorId[];
    cyclesToGenerate: number;
  }) => {
    const { cycles, dateCycleMap } = generateFourWeekCycles(
      {
        year: store.year,
        ...config,
      },
      store.periods
    );

    setStore((prev) => {
      // Preserve other years' markings if any
      const preservedOtherYears: Record<string, string> = {};
      for (const [ds, cid] of Object.entries(prev.dateCycleMap)) {
        if (!ds.startsWith(`${prev.year}-`)) {
          preservedOtherYears[ds] = cid;
        }
      }
      return {
        ...prev,
        classDays: config.classDays,
        cycles,
        cyclesByYear: {
          ...(prev.cyclesByYear ?? {}),
          [prev.year]: cycles,
        },
        dateCycleMap: { ...preservedOtherYears, ...dateCycleMap },
      };
    });

    if (cycles[0]) {
      setActiveCycleId(cycles[0].id);
    }
    setShowAutoFillModal(false);
  };

  const handleSavePeriod = (period: PeriodSchedule) => {
    setStore((prev) => {
      const exists = prev.periods.some((p) => p.id === period.id);
      const nextPeriods = exists
        ? prev.periods.map((p) => (p.id === period.id ? period : p))
        : [...prev.periods, period];
      return { ...prev, periods: nextPeriods };
    });
    setPeriodModalState({ open: false });
    setSideTab('periods');
    setToolMode('inspect');
  };

  const handleDeletePeriod = (periodId: string) => {
    setStore((prev) => ({
      ...prev,
      periods: prev.periods.filter((p) => p.id !== periodId),
    }));
  };

  const handleSaveDaySchedule = (schedule: DaySchedule) => {
    setStore((prev) => ({
      ...prev,
      daySchedules: {
        ...prev.daySchedules,
        [schedule.date]: schedule,
      },
    }));
  };

  const handleDeleteDaySchedule = (dateStr: string) => {
    setStore((prev) => {
      const next = { ...prev.daySchedules };
      delete next[dateStr];
      return { ...prev, daySchedules: next };
    });
  };

  const handleAssignDateMonthClass = (
    dateStr: string,
    monthNum: number | null,
    applyToWeek: boolean
  ) => {
    setStore((prev) => {
      const nextMap = { ...prev.dateCycleMap };
      const targetDates = applyToWeek
        ? getWeekDatesForDate(dateStr).filter((ds) => {
            const d = parseDateStr(ds);
            return (
              d.getFullYear() === prev.year && prev.classDays.includes(d.getDay())
            );
          })
        : [dateStr];

      if (monthNum === null) {
        for (const ds of targetDates) {
          delete nextMap[ds];
        }
        return { ...prev, dateCycleMap: nextMap };
      }

      let nextCycles = prev.cycles;
      let targetCycle =
        prev.cycles.find((c) => c.order === monthNum) ??
        prev.cycles.find((c) => c.label.startsWith(`${monthNum}월`));

      if (!targetCycle) {
        targetCycle = {
          id: `cycle-${prev.year}-${monthNum}-${Date.now()}`,
          order: monthNum,
          label: `${monthNum}월 수업`,
          colorId:
            DEFAULT_CYCLE_SEQUENCE[
              (monthNum - 1) % DEFAULT_CYCLE_SEQUENCE.length
            ],
        };
        nextCycles = [...prev.cycles, targetCycle].sort(
          (a, b) => a.order - b.order
        );
      }

      for (const ds of targetDates) {
        nextMap[ds] = targetCycle.id;
      }

      return {
        ...prev,
        cycles: nextCycles,
        cyclesByYear: {
          ...(prev.cyclesByYear ?? {}),
          [prev.year]: nextCycles,
        },
        dateCycleMap: nextMap,
      };
    });
  };

  const handleUpdateCycle = (
    cycleId: string,
    updates: Partial<CycleDefinition>
  ) => {
    setStore((prev) => {
      const nextCycles = prev.cycles.map((c) =>
        c.id === cycleId ? { ...c, ...updates } : c
      );
      return {
        ...prev,
        cycles: nextCycles,
        cyclesByYear: {
          ...(prev.cyclesByYear ?? {}),
          [prev.year]: nextCycles,
        },
      };
    });
  };

  const handleDeleteCycle = (cycleId: string) => {
    setStore((prev) => {
      const nextCycles = prev.cycles.filter((c) => c.id !== cycleId);
      const nextMap: Record<string, string> = {};
      for (const [ds, cid] of Object.entries(prev.dateCycleMap)) {
        if (cid !== cycleId) nextMap[ds] = cid;
      }
      return {
        ...prev,
        cycles: nextCycles,
        cyclesByYear: {
          ...(prev.cyclesByYear ?? {}),
          [prev.year]: nextCycles,
        },
        dateCycleMap: nextMap,
      };
    });
  };

  const labelFontSizePt = store.labelFontSizePt ?? 6;
  const handleLabelFontSizeChange = (nextPt: number) => {
    setStore((prev) => ({
      ...prev,
      labelFontSizePt: Math.min(10, Math.max(4, Math.round(nextPt * 2) / 2)),
    }));
  };

  const yearColor = store.yearColor ?? '#1E40AF';
  const handleYearColorChange = (colorHex: string) => {
    setStore((prev) => ({ ...prev, yearColor: colorHex }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F8] text-slate-900">
      <TopBar
        onOpenAutoFill={() => setShowAutoFillModal(true)}
        onOpenPeriodModal={() =>
          setPeriodModalState({ open: true, editing: null })
        }
        onOpenBackupModal={() => setShowBackupModal(true)}
        onPrint={() => window.print()}
      />

      <Toolbar
        year={store.year}
        onYearChange={handleYearChange}
        toolMode={toolMode}
        onToolModeChange={(mode) => {
          setToolMode(mode);
          if (mode !== 'range') setRangeAnchor(null);
        }}
        paintUnit={paintUnit}
        onPaintUnitChange={setPaintUnit}
        cycles={store.cycles}
        activeCycleId={activeCycleId}
        onActiveCycleChange={setActiveCycleId}
        onAddNewCycle={handleAddNewCycle}
        autoAdvanceCycle={autoAdvanceCycle}
        onAutoAdvanceChange={setAutoAdvanceCycle}
        classDays={store.classDays}
        onToggleClassDay={handleToggleClassDay}
        rangeAnchor={rangeAnchor}
        onCancelRange={() => setRangeAnchor(null)}
        labelFontSizePt={labelFontSizePt}
        onLabelFontSizeChange={handleLabelFontSizeChange}
        yearColor={yearColor}
        onYearColorChange={handleYearColorChange}
      />

      {/* Main Workspace: 12-Month Wall Poster + Contextual Side Inspector */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-5 flex flex-col lg:flex-row items-start gap-6 print:p-0 print:m-0 print:block print:max-w-none">
        <YearPoster
          year={store.year}
          yearMemo={store.yearMemos[store.year] ?? ''}
          onYearMemoChange={(memo) =>
            setStore((prev) => ({
              ...prev,
              yearMemos: { ...prev.yearMemos, [prev.year]: memo },
            }))
          }
          toolMode={toolMode}
          paintUnit={paintUnit}
          classDays={store.classDays}
          cycles={store.cycles}
          activeCycleId={activeCycleId}
          onSelectCycleFromLegend={(cycleId) => {
            setActiveCycleId(cycleId);
            setToolMode('paint-cycle');
          }}
          dateCycleMap={store.dateCycleMap}
          daySchedules={store.daySchedules}
          periods={store.periods}
          selectedDate={selectedDate}
          rangeAnchor={rangeAnchor}
          hoverDate={hoverDate}
          isDraggingPaint={isDraggingPaint}
          onCellMouseDown={handleCellMouseDown}
          onCellMouseEnter={handleCellMouseEnter}
          onWeekRowMouseDown={handleWeekRowMouseDown}
          onWeekRowMouseEnter={handleWeekRowMouseEnter}
          labelFontSizePt={labelFontSizePt}
          yearColor={yearColor}
        />

        <SidePanel
          year={store.year}
          activeTab={sideTab}
          onTabChange={setSideTab}
          selectedDate={selectedDate}
          onSelectDate={(ds) => {
            setSelectedDate(ds);
            setSideTab('day');
          }}
          cycles={store.cycles}
          dateCycleMap={store.dateCycleMap}
          onAssignDateMonthClass={handleAssignDateMonthClass}
          daySchedules={store.daySchedules}
          onSaveDaySchedule={handleSaveDaySchedule}
          onDeleteDaySchedule={handleDeleteDaySchedule}
          periods={store.periods}
          onOpenNewPeriod={() =>
            setPeriodModalState({ open: true, editing: null })
          }
          onEditPeriod={(period) =>
            setPeriodModalState({ open: true, editing: period })
          }
          onDeletePeriod={handleDeletePeriod}
          onStartRangeDrag={() => {
            setToolMode('range');
            setRangeAnchor(null);
          }}
          onUpdateCycle={handleUpdateCycle}
          onAddCycle={handleAddNewCycle}
          onDeleteCycle={handleDeleteCycle}
          onSelectCycleBrush={(cycleId) => {
            setActiveCycleId(cycleId);
            setToolMode('paint-cycle');
          }}
          onOpenAutoFill={() => setShowAutoFillModal(true)}
          stickyNote={store.stickyNotes[store.year] ?? ''}
          onStickyNoteChange={(note) =>
            setStore((prev) => ({
              ...prev,
              stickyNotes: { ...prev.stickyNotes, [prev.year]: note },
            }))
          }
          labelFontSizePt={labelFontSizePt}
          onLabelFontSizeChange={handleLabelFontSizeChange}
        />
      </main>

      {showAutoFillModal && (
        <AutoFillModal
          year={store.year}
          initialClassDays={store.classDays}
          onClose={() => setShowAutoFillModal(false)}
          onApply={handleAutoFillApply}
        />
      )}

      {periodModalState.open && (
        <PeriodModal
          year={store.year}
          initialPeriod={periodModalState.editing}
          initialStartDate={periodModalState.startDate}
          initialEndDate={periodModalState.endDate}
          onClose={() => setPeriodModalState({ open: false })}
          onSave={handleSavePeriod}
        />
      )}

      {showBackupModal && (
        <BackupModal
          store={store}
          onClose={() => setShowBackupModal(false)}
          onImport={(imported) => {
            const normalized = normalizeStore(imported);
            setStore(normalized);
            if (normalized.cycles[0]) {
              setActiveCycleId(normalized.cycles[0].id);
            }
            setSelectedDate(getFirstMondayOfYear(normalized.year));
          }}
          onResetToSample={() => {
            const sample = createInitialStoreForYear(store.year);
            setStore(sample);
            setActiveCycleId(sample.cycles[0].id);
            setSelectedDate(getFirstMondayOfYear(store.year));
          }}
          onClearAll={() => {
            const empty = createEmptyStore(store.year);
            setStore(empty);
            setActiveCycleId(empty.cycles[0].id);
            setSelectedDate(getFirstMondayOfYear(store.year));
          }}
        />
      )}
    </div>
  );
}
