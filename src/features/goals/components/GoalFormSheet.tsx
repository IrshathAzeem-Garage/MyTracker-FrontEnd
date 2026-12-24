import { useEffect, useState, type FormEvent } from 'react';
import { getAppDay } from '../../../domain/day';
import type { Goal } from '../../../domain/goals';
import { Button } from '../../../components/ui/Button';
import { ConfirmSheet } from '../../../components/ui/ConfirmSheet';
import { Sheet } from '../../../components/ui/Sheet';
import { useAddGoal, useDeleteGoal, useEditGoal } from '../hooks';
import { goalSchema } from '../schema';

export interface GoalFormSheetProps {
  open: boolean;
  onClose: () => void;
  goal?: Goal | null;
}

export function GoalFormSheet({ open, onClose, goal }: GoalFormSheetProps) {
  const isEditing = Boolean(goal);
  const addMutation = useAddGoal();
  const editMutation = useEditGoal();
  const deleteMutation = useDeleteGoal();

  const [name, setName] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [subDraft, setSubDraft] = useState('');
  const [subs, setSubs] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (goal) {
      setName(goal.name);
      setTargetDate(goal.target_date ?? '');
    } else {
      setName('');
      setTargetDate('');
    }
    setSubDraft('');
    setSubs([]);
    setError('');
    setConfirmDelete(false);
  }, [open, goal]);

  const addSub = () => {
    const trimmed = subDraft.trim();
    if (!trimmed) return;
    setSubs((prev) => [...prev, trimmed]);
    setSubDraft('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanDate = targetDate.trim() ? targetDate.trim() : null;
    const parsed = goalSchema.safeParse({ name, target_date: cleanDate });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check goal details.');
      return;
    }

    const startRef = goal ? goal.start_date : getAppDay();
    if (parsed.data.target_date && parsed.data.target_date <= startRef) {
      setError('Target date must be after the start date.');
      return;
    }

    try {
      if (goal) {
        await editMutation.mutateAsync({
          id: goal.id,
          body: { name: parsed.data.name, target_date: parsed.data.target_date },
        });
      } else {
        const finalSubs = subDraft.trim() ? [...subs, subDraft.trim()] : subs;
        await addMutation.mutateAsync({
          name: parsed.data.name,
          target_date: parsed.data.target_date,
          milestones: finalSubs,
        });
      }
      onClose();
    } catch {
      // toast handled by mutation
    }
  };

  const handleDelete = async () => {
    if (!goal) return;
    try {
      await deleteMutation.mutateAsync(goal.id);
      setConfirmDelete(false);
      onClose();
    } catch {
      // toast handled by mutation
    }
  };

  const pending = addMutation.isPending || editMutation.isPending;

  return (
    <>
      <Sheet open={open} onClose={onClose} title={isEditing ? 'Edit goal' : 'New goal'}>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-[13px] text-[var(--mut)]">
            Name
            <input
              type="text"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Example: Become an AI engineer"
              className="h-12 w-full box-border border border-[var(--line)] rounded-[10px] px-3 text-[15px] text-[var(--ink)] bg-[var(--card)] focus:outline-2 focus:outline-[var(--pri)]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[13px] text-[var(--mut)]">
            Target date (leave empty if none)
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="h-12 w-full box-border border border-[var(--line)] rounded-[10px] px-3 text-[15px] text-[var(--ink)] bg-[var(--card)] focus:outline-2 focus:outline-[var(--pri)]"
            />
          </label>

          {!isEditing && (
            <div className="flex flex-col gap-2">
              <div className="text-[13px] text-[var(--mut)]">Sub tasks</div>
              {subs.map((item, idx) => (
                <div
                  key={`${item}-${idx}`}
                  className="flex items-center justify-between border-b border-[var(--line)] text-sm py-1"
                >
                  <span className="truncate">{item}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${item}`}
                    onClick={() => setSubs((prev) => prev.filter((_, i) => i !== idx))}
                    className="w-11 h-11 flex-none border-0 bg-transparent text-[var(--mut)] text-lg cursor-pointer"
                  >
                    &times;
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={subDraft}
                  onChange={(e) => setSubDraft(e.target.value)}
                  aria-label="Sub task"
                  maxLength={80}
                  placeholder="Example: Learn FastAPI"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSub();
                    }
                  }}
                  className="flex-1 min-w-0 h-11 box-border border border-[var(--line)] rounded-[10px] px-3 text-sm bg-[var(--card)] text-[var(--ink)]"
                />
                <Button type="button" variant="secondary" onClick={addSub}>
                  Add
                </Button>
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="text-[13px] font-medium text-[#C65B55]">
              {error}
            </div>
          )}

          <Button
            type="submit"
            fullWidth
            className="min-h-[48px] rounded-[10px] shadow-none bg-[var(--pri)]"
            disabled={pending}
          >
            {pending ? 'Saving...' : 'Save'}
          </Button>

          {isEditing && (
            <Button
              type="button"
              variant="danger"
              fullWidth
              className="rounded-[10px]"
              onClick={() => setConfirmDelete(true)}
            >
              Delete goal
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
        title="Delete goal?"
        description="This permanently removes the goal and all of its sub tasks."
        confirmLabel="Delete"
        pending={deleteMutation.isPending}
      />
    </>
  );
}
