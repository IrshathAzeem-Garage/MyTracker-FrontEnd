import { useEffect, useState, type FormEvent } from 'react';
import { getAppDay } from '../../../domain/day';
import type { QuitHabit } from '../../../domain/quit';
import { Button } from '../../../components/ui/Button';
import { ConfirmSheet } from '../../../components/ui/ConfirmSheet';
import { Sheet } from '../../../components/ui/Sheet';
import { useAddQuit, useDeleteQuit, useEditQuit } from '../hooks';
import { quitSchema } from '../schema';

export interface QuitFormSheetProps {
  open: boolean;
  onClose: () => void;
  quit?: QuitHabit | null;
}

export function QuitFormSheet({ open, onClose, quit }: QuitFormSheetProps) {
  const isEditing = Boolean(quit);
  const today = getAppDay();
  const addMutation = useAddQuit();
  const editMutation = useEditQuit();
  const deleteMutation = useDeleteQuit();

  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (quit) {
      setName(quit.name);
      setStartDate(quit.start_date);
    } else {
      setName('');
      setStartDate(today);
    }
    setError('');
    setConfirmDelete(false);
  }, [open, quit, today]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = quitSchema.safeParse({ name, start_date: startDate });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check habit details.');
      return;
    }
    if (parsed.data.start_date > today) {
      setError('Start date cannot be in the future.');
      return;
    }

    try {
      if (quit) {
        await editMutation.mutateAsync({ id: quit.id, body: parsed.data });
      } else {
        await addMutation.mutateAsync(parsed.data);
      }
      onClose();
    } catch {
      // toast handled by mutation
    }
  };

  const handleDelete = async () => {
    if (!quit) return;
    try {
      await deleteMutation.mutateAsync(quit.id);
      setConfirmDelete(false);
      onClose();
    } catch {
      // toast handled by mutation
    }
  };

  const pending = addMutation.isPending || editMutation.isPending;

  return (
    <>
      <Sheet open={open} onClose={onClose} title={isEditing ? 'Edit habit' : 'New habit to let go'}>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 font-ui text-xs font-bold text-forest">
            Name
            <input
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Example: Junk food"
              className="h-12 w-full box-border border border-border rounded-[16px] px-3.5 text-[15px] text-forest bg-white"
            />
          </label>

          <label className="flex flex-col gap-1.5 font-ui text-xs font-bold text-forest">
            Start date
            <input
              type="date"
              max={today}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-12 w-full box-border border border-border rounded-[16px] px-3.5 text-[15px] text-forest bg-white"
            />
          </label>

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
              onClick={() => setConfirmDelete(true)}
            >
              Delete habit
            </Button>
          )}

          <Button type="button" variant="ghost" fullWidth onClick={onClose}>
            Cancel
          </Button>
        </form>
      </Sheet>

      <ConfirmSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete habit?"
        description="This permanently removes the habit and its slip history."
        confirmLabel="Delete"
        pending={deleteMutation.isPending}
      />
    </>
  );
}
