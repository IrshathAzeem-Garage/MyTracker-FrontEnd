import { useEffect, useState, type FormEvent } from 'react';
import type { Habit, RoutineIcon, TimeOfDay } from '../../../domain/streak';
import { Button } from '../../../components/ui/Button';
import { ConfirmSheet } from '../../../components/ui/ConfirmSheet';
import { Sheet } from '../../../components/ui/Sheet';
import { useAddHabit, useEditHabit } from '../hooks';
import { ROUTINE_ICONS, TIME_OF_DAY_OPTIONS, WEEKDAY_OPTIONS } from '../icons';
import { routineSchema } from '../schema';

export interface RoutineFormSheetProps {
  open: boolean;
  onClose: () => void;
  habit?: Habit | null;
}

export function RoutineFormSheet({ open, onClose, habit }: RoutineFormSheetProps) {
  const isEditing = Boolean(habit);
  const addMutation = useAddHabit();
  const editMutation = useEditHabit();

  const [name, setName] = useState('');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5, 6, 7]);
  const [icon, setIcon] = useState<RoutineIcon>('check');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('anytime');
  const [error, setError] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (habit) {
      setName(habit.name);
      setWeekdays([...habit.weekdays]);
      setIcon(habit.icon);
      setTimeOfDay(habit.time_of_day);
    } else {
      setName('');
      setWeekdays([1, 2, 3, 4, 5, 6, 7]);
      setIcon('check');
      setTimeOfDay('anytime');
    }
    setError('');
    setConfirmArchive(false);
  }, [open, habit]);

  const toggleWeekday = (dayNum: number) => {
    setWeekdays((prev) =>
      prev.includes(dayNum) ? prev.filter((d) => d !== dayNum) : [...prev, dayNum].sort(),
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = routineSchema.safeParse({
      name,
      weekdays,
      icon,
      time_of_day: timeOfDay,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check routine details.');
      return;
    }

    try {
      if (habit) {
        await editMutation.mutateAsync({ id: habit.id, body: parsed.data });
      } else {
        await addMutation.mutateAsync(parsed.data);
      }
      onClose();
    } catch {
      // toast shown by mutation hook
    }
  };

  const handleArchive = async () => {
    if (!habit) return;
    try {
      await editMutation.mutateAsync({ id: habit.id, body: { archived: true } });
      setConfirmArchive(false);
      onClose();
    } catch {
      // toast shown by mutation hook
    }
  };

  const pending = addMutation.isPending || editMutation.isPending;

  return (
    <>
      <Sheet open={open} onClose={onClose} title={isEditing ? 'Edit ritual' : 'New ritual'}>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1.5 font-ui text-xs font-bold text-forest">
            Name
            <input
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Example: Morning walk"
              className="h-12 w-full box-border border border-border rounded-[16px] px-3.5 text-[15px] text-forest bg-white"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="font-ui text-xs font-bold text-forest">Days</span>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAY_OPTIONS.map((w) => {
                const selected = weekdays.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    aria-label={w.label}
                    aria-pressed={selected}
                    onClick={() => toggleWeekday(w.id)}
                    className={[
                      'min-h-[44px] rounded-full font-ui font-bold text-xs border cursor-pointer transition-colors',
                      selected
                        ? 'bg-olive text-white border-olive'
                        : 'bg-white text-forest border-border',
                    ].join(' ')}
                  >
                    {w.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-ui text-xs font-bold text-forest">Time of day</span>
            <div className="grid grid-cols-4 gap-1.5">
              {TIME_OF_DAY_OPTIONS.map((t) => {
                const selected = timeOfDay === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTimeOfDay(t.id)}
                    className={[
                      'min-h-[44px] rounded-full font-ui font-bold text-xs border cursor-pointer transition-colors',
                      selected
                        ? 'bg-champagne text-forest border-champagne-border'
                        : 'bg-white text-forest-soft border-border',
                    ].join(' ')}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-ui text-xs font-bold text-forest">Icon</span>
            <div className="grid grid-cols-7 gap-1.5">
              {ROUTINE_ICONS.map((item) => {
                const Icon = item.Icon;
                const selected = icon === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.label}
                    aria-pressed={selected}
                    onClick={() => setIcon(item.id)}
                    className={[
                      'min-h-[44px] rounded-[14px] flex items-center justify-center cursor-pointer border-2 transition-transform text-forest',
                      selected ? 'border-olive scale-105' : 'border-transparent',
                    ].join(' ')}
                    style={{ background: item.bgVar }}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div role="alert" className="text-[13px] font-semibold text-miss">
              {error}
            </div>
          )}

          <Button type="submit" fullWidth className="min-h-[48px]" disabled={pending}>
            {pending ? 'Saving...' : 'Save'}
          </Button>

          {isEditing && (
            <Button
              type="button"
              variant="danger"
              fullWidth
              onClick={() => setConfirmArchive(true)}
            >
              Archive ritual
            </Button>
          )}

          <Button type="button" variant="ghost" fullWidth onClick={onClose}>
            Cancel
          </Button>
        </form>
      </Sheet>

      <ConfirmSheet
        open={confirmArchive}
        onClose={() => setConfirmArchive(false)}
        onConfirm={handleArchive}
        title="Archive ritual?"
        description="Past history is kept, and it will stop appearing from today onward."
        confirmLabel="Archive"
        pending={editMutation.isPending}
      />
    </>
  );
}
