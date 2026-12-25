import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { PageHeader } from '../../../app/AppLayout';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { addDays, getAppDay } from '../../../domain/day';
import { isHabitScheduledOn, type Habit } from '../../../domain/streak';
import { useHabitLogs, useHabits, useLogMutation } from '../hooks';
import { ReasonSheet } from './ReasonSheet';
import { RoutineCard } from './RoutineCard';
import { RoutineFormSheet } from './RoutineFormSheet';

export function TodayPage() {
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

  const scheduledForDay = useMemo(
    () => habits.filter((h) => isHabitScheduledOn(h, selectedDay)),
    [habits, selectedDay],
  );

  const logByHabitDay = useMemo(() => {
    const map = new Map<string, (typeof logs)[number]>();
    for (const l of logs) map.set(`${l.habit_id}:${l.log_date}`, l);
    return map;
  }, [logs]);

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
    <div className="flex flex-col gap-4 min-w-0">
      <PageHeader
        title={selectedDay === yesterday ? 'Yesterday' : 'Today'}
        subtitle="Small rituals, gently kept."
        action={<Button onClick={handleOpenAdd}>Add routine</Button>}
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedDay(today)}
          className={[
            'min-h-[44px] px-4 rounded-full font-ui text-xs font-bold border cursor-pointer transition-colors',
            selectedDay === today
              ? 'bg-forest text-ivory border-forest'
              : 'bg-ivory text-forest border-border',
          ].join(' ')}
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => setSelectedDay(yesterday)}
          className={[
            'min-h-[44px] px-4 rounded-full font-ui text-xs font-bold border cursor-pointer transition-colors',
            selectedDay === yesterday
              ? 'bg-forest text-ivory border-forest'
              : 'bg-ivory text-forest border-border',
          ].join(' ')}
        >
          Yesterday
        </button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="h-[84px] animate-pulse bg-light-sage" >
              <span className="sr-only">Loading ritual</span>
            </Card>
          ))}
        </div>
      )}

      {isError && (
        <Card>
          <div className="text-sm font-bold text-miss">
            Could not load rituals. Please try again.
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

      {!isLoading && !isError && habits.length === 0 && (
        <Card className="text-center py-10 flex flex-col items-center gap-3">
          <div className="font-serif text-[24px] text-forest">No rituals yet</div>
          <p className="m-0 text-sm text-forest-body max-w-[320px]">
            Add your first daily ritual to start building your streak.
          </p>
          <Button onClick={handleOpenAdd}>Add routine</Button>
        </Card>
      )}

      {!isLoading && !isError && habits.length > 0 && scheduledForDay.length === 0 && (
        <Card className="text-center py-10 flex flex-col items-center gap-3">
          <div className="font-serif text-[24px] text-forest">
            Nothing scheduled for {selectedDay === yesterday ? 'yesterday' : 'today'}
          </div>
          <p className="m-0 text-sm text-forest-body max-w-[320px]">
            Rest days never break your streak. You can still add a new ritual anytime.
          </p>
          <Button onClick={handleOpenAdd}>Add routine</Button>
        </Card>
      )}

      {!isLoading && !isError && scheduledForDay.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-4 items-start"
        >
          {scheduledForDay.map((habit) => (
            <RoutineCard
              key={habit.id}
              habit={habit}
              log={logByHabitDay.get(`${habit.id}:${selectedDay}`)}
              onToggleDone={() => handleToggleDone(habit)}
              onAskMiss={() => setMissTargetHabitId(habit.id)}
              onEdit={() => {
                setEditingHabit(habit);
                setFormOpen(true);
              }}
            />
          ))}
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
    </div>
  );
}
