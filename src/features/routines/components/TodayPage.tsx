import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { PageHeader, useAppLayout } from '../../../app/AppLayout';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { addDays, formatShortDay, getAppDay } from '../../../domain/day';
import {
  computeStreakAndHistory,
  isHabitScheduledOn,
  type Habit,
  type TimeOfDay,
} from '../../../domain/streak';
import { useHabitLogs, useHabits, useLogMutation } from '../hooks';
import { ReasonSheet } from './ReasonSheet';
import { RoutineCard } from './RoutineCard';
import { RoutineFormSheet } from './RoutineFormSheet';

const GROUPS: { id: TimeOfDay; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'day', label: 'Day' },
  { id: 'night', label: 'Night' },
  { id: 'anytime', label: 'Anytime' },
];

export function TodayPage() {
  const { wide } = useAppLayout();
  const today = getAppDay();
  const yesterday = addDays(today, -1);
  const [selectedDay, setSelectedDay] = useState<string>(today);
  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [missTargetHabitId, setMissTargetHabitId] = useState<string | null>(null);

  const habitsQuery = useHabits();
  const logsQuery = useHabitLogs();
  const logMutation = useLogMutation();

  const habits = habitsQuery.data ?? [];
  const logs = logsQuery.data ?? [];

  const streakResult = useMemo(
    () => computeStreakAndHistory(habits, logs, today),
    [habits, logs, today],
  );

  const stripDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  }, [today]);

  const scheduledForDay = useMemo(
    () => habits.filter((h) => isHabitScheduledOn(h, selectedDay)),
    [habits, selectedDay],
  );

  const logByHabitDay = useMemo(() => {
    const map = new Map<string, (typeof logs)[number]>();
    for (const l of logs) map.set(`${l.habit_id}:${l.log_date}`, l);
    return map;
  }, [logs]);

  const doneCount = scheduledForDay.filter(
    (h) => logByHabitDay.get(`${h.id}:${selectedDay}`)?.status === 'done',
  ).length;
  const totalCount = scheduledForDay.length;
  const dayPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const need = Math.ceil(totalCount * 0.8);
  const left = Math.max(0, need - doneCount);

  const grouped = useMemo(() => {
    return GROUPS.map((g) => {
      const items = scheduledForDay.filter((h) => h.time_of_day === g.id);
      const doneInGroup = items.filter(
        (h) => logByHabitDay.get(`${h.id}:${selectedDay}`)?.status === 'done',
      ).length;
      return { ...g, items, countLabel: `${doneInGroup} / ${items.length}` };
    }).filter((g) => g.items.length > 0);
  }, [scheduledForDay, logByHabitDay, selectedDay]);

  const handleOpenAdd = () => {
    setEditingHabit(null);
    setFormOpen(true);
  };

  const handleToggleDone = (habit: Habit) => {
    const current = logByHabitDay.get(`${habit.id}:${selectedDay}`);
    logMutation.mutate({
      habitId: habit.id,
      day: selectedDay,
      status: current?.status === 'done' ? null : 'done',
    });
  };

  const handleSelectMissReason = (reason: string) => {
    if (!missTargetHabitId) return;
    logMutation.mutate({
      habitId: missTargetHabitId,
      day: selectedDay,
      status: 'missed',
      miss_reason: reason,
    });
    setMissTargetHabitId(null);
  };

  const isLoading = habitsQuery.isLoading || logsQuery.isLoading;
  const isError = habitsQuery.isError || logsQuery.isError;

  return (
    <>
      <PageHeader
        title={selectedDay === yesterday ? 'Yesterday' : 'Today'}
        action={
          <Button onClick={handleOpenAdd}>
            {wide ? 'Add routine' : '+ Add routine'}
          </Button>
        }
      />

      {isLoading && (
        <Card>
          <div className="text-sm font-semibold text-[var(--mut)]">Loading routines...</div>
        </Card>
      )}

      {isError && (
        <Card>
          <div className="text-sm font-bold text-[#C65B55]">
            Could not load routines. Please try again.
          </div>
          <Button
            variant="outline"
            className="mt-3"
            onClick={() => {
              habitsQuery.refetch();
              logsQuery.refetch();
            }}
          >
            Retry
          </Button>
        </Card>
      )}

      {!isLoading && !isError && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="flex flex-col gap-[14px]"
        >
          {/* 7-day date strip with Today / Yesterday switch */}
          <div className="grid grid-cols-7 gap-1.5">
            {stripDays.map((d) => {
              const { label, dayNum } = formatShortDay(d);
              const isSelected = d === selectedDay;
              const isEditable = d === today || d === yesterday;
              const summary = streakResult.dayMap[d];
              const met = summary?.status === 'met' || summary?.status === 'frozen';

              const bg = isSelected ? '#176B55' : 'var(--card)';
              const fg = isSelected
                ? '#FFFFFF'
                : d === today || met || summary?.status === 'none' || !summary
                  ? 'var(--ink)'
                  : '#C65B55';

              if (isEditable) {
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDay(d)}
                    aria-label={d === today ? 'Switch to Today' : 'Switch to Yesterday'}
                    aria-pressed={isSelected}
                    className="bg-[var(--card)] border border-[var(--line)] rounded-[16px] py-[9px] text-center shadow-[0_8px_24px_rgba(23,45,37,0.06)] cursor-pointer transition-transform active:scale-94"
                    style={{ background: bg, color: fg }}
                  >
                    <div className="text-[11px] font-bold">{label}</div>
                    <div className="text-[17px] font-extrabold">{dayNum}</div>
                  </button>
                );
              }

              return (
                <div
                  key={d}
                  className="bg-[var(--card)] border border-[var(--line)] rounded-[16px] py-[9px] text-center shadow-[0_8px_24px_rgba(23,45,37,0.06)]"
                  style={{ background: bg, color: fg }}
                >
                  <div className="text-[11px] font-bold">{label}</div>
                  <div className="text-[17px] font-extrabold">{dayNum}</div>
                </div>
              );
            })}
          </div>

          {/* Today / Yesterday quick switch */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDay(today)}
              className={[
                'min-h-[36px] px-3.5 rounded-full text-xs font-extrabold border cursor-pointer',
                selectedDay === today
                  ? 'bg-[var(--pri)] text-white border-[var(--pri)]'
                  : 'bg-[var(--card)] text-[var(--mut)] border-[var(--line)]',
              ].join(' ')}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setSelectedDay(yesterday)}
              className={[
                'min-h-[36px] px-3.5 rounded-full text-xs font-extrabold border cursor-pointer',
                selectedDay === yesterday
                  ? 'bg-[var(--pri)] text-white border-[var(--pri)]'
                  : 'bg-[var(--card)] text-[var(--mut)] border-[var(--line)]',
              ].join(' ')}
            >
              Yesterday
            </button>
            <span className="ml-auto text-xs font-bold text-[var(--mut)]">
              Streak: {streakResult.streak} {streakResult.streak === 1 ? 'day' : 'days'}
            </span>
          </div>

          {habits.length === 0 ? (
            <Card className="text-center py-8 flex flex-col items-center gap-3">
              <div className="font-extrabold text-[16px] text-[var(--ink)]">
                No routines yet
              </div>
              <p className="m-0 text-[13px] text-[var(--mut)] max-w-[300px]">
                Add your first daily routine to start building your streak.
              </p>
              <Button onClick={handleOpenAdd}>Add routine</Button>
            </Card>
          ) : scheduledForDay.length === 0 ? (
            <Card className="text-center py-8 flex flex-col items-center gap-3">
              <div className="font-extrabold text-[16px] text-[var(--ink)]">
                Nothing scheduled for {selectedDay === yesterday ? 'yesterday' : 'today'}
              </div>
              <p className="m-0 text-[13px] text-[var(--mut)] max-w-[300px]">
                Rest days never break your streak. You can still add a new routine anytime.
              </p>
              <Button onClick={handleOpenAdd}>Add routine</Button>
            </Card>
          ) : (
            <>
              <Card>
                <div className="flex justify-between text-[13px] font-extrabold">
                  <span>
                    {doneCount} of {totalCount} done
                  </span>
                  <span className="text-[var(--mut)]">
                    {left <= 0
                      ? 'Target met. Streak is safe.'
                      : `${left} more to keep your streak`}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[var(--sage)] mt-2.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-500 ease-out"
                    style={{
                      width: `${dayPct}%`,
                      background: 'linear-gradient(90deg, #176B55, #5FD3AC)',
                    }}
                  />
                </div>
              </Card>

              <div className="text-[12px] text-[var(--mut)]">
                Slide right when done. Slide left if you missed it.
              </div>

              {grouped.map((group) => (
                <div key={group.id} className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-2.5 text-[13px] font-extrabold mt-1">
                    <span>{group.label}</span>
                    <span className="flex-1 h-px bg-[var(--line)]" />
                    <span className="text-[var(--mut)]">{group.countLabel}</span>
                  </div>

                  <div className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-2.5">
                    {group.items.map((habit) => {
                      const recent7 = stripDays.map((d) => {
                        const s = logByHabitDay.get(`${habit.id}:${d}`)?.status;
                        return s ?? 'pending';
                      });
                      return (
                        <RoutineCard
                          key={habit.id}
                          habit={habit}
                          log={logByHabitDay.get(`${habit.id}:${selectedDay}`)}
                          recent7={recent7}
                          onToggleDone={() => handleToggleDone(habit)}
                          onAskMiss={() => setMissTargetHabitId(habit.id)}
                          onEdit={() => {
                            setEditingHabit(habit);
                            setFormOpen(true);
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </>
          )}
        </motion.div>
      )}

      <RoutineFormSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        habit={editingHabit}
      />

      <ReasonSheet
        open={missTargetHabitId !== null}
        kind="miss"
        onClose={() => setMissTargetHabitId(null)}
        onSelect={handleSelectMissReason}
      />
    </>
  );
}
