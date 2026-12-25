import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Check, Pencil } from 'lucide-react';
import { PageHeader } from '../../../app/AppLayout';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { getAppDay } from '../../../domain/day';
import { computeGoalProgress, type Goal } from '../../../domain/goals';
import {
  useAddMilestone,
  useDeleteMilestone,
  useGoals,
  useToggleMilestone,
} from '../hooks';
import { milestoneSchema } from '../schema';
import { GoalFormSheet } from './GoalFormSheet';

const RING_CIRCUMFERENCE = 213.6;

export function GoalsPage() {
  const today = getAppDay();
  const goalsQuery = useGoals();
  const addMilestoneMutation = useAddMilestone();
  const toggleMilestoneMutation = useToggleMilestone();
  const deleteMilestoneMutation = useDeleteMilestone();

  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const goals = goalsQuery.data ?? [];

  const handleOpenAdd = () => {
    setEditingGoal(null);
    setFormOpen(true);
  };

  const handleAddSub = (e: FormEvent, goalId: string) => {
    e.preventDefault();
    const parsed = milestoneSchema.safeParse({ title: drafts[goalId] ?? '' });
    if (!parsed.success) return;
    addMilestoneMutation.mutate(
      { goalId, title: parsed.data.title },
      {
        onSuccess: () => {
          setDrafts((prev) => ({ ...prev, [goalId]: '' }));
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-4 min-w-0">
      <PageHeader
        title="Goals"
        subtitle="The bigger story you are writing."
        action={<Button onClick={handleOpenAdd}>Add goal</Button>}
      />

      {goalsQuery.isLoading && (
        <div className="grid grid-cols-1 min-[900px]:grid-cols-3 gap-[18px]">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-[220px] animate-pulse bg-light-sage">
              <span className="sr-only">Loading goal</span>
            </Card>
          ))}
        </div>
      )}

      {goalsQuery.isError && (
        <Card>
          <div className="text-sm font-bold text-miss">
            Could not load goals. Please try again.
          </div>
          <Button variant="outline" className="mt-3" onClick={() => goalsQuery.refetch()}>
            Retry
          </Button>
        </Card>
      )}

      {!goalsQuery.isLoading && !goalsQuery.isError && goals.length === 0 && (
        <Card className="text-center py-10 flex flex-col items-center gap-3">
          <div className="font-serif text-[24px] text-forest">No goals yet</div>
          <p className="m-0 text-sm text-forest-body max-w-[320px]">
            Set a goal with an optional end date and break it into small sub tasks.
          </p>
          <Button onClick={handleOpenAdd}>Add goal</Button>
        </Card>
      )}

      {!goalsQuery.isLoading && !goalsQuery.isError && goals.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="grid grid-cols-1 min-[900px]:grid-cols-3 gap-[18px] items-start"
        >
          {goals.map((goal) => {
            const progress = computeGoalProgress(goal, today);
            const ringOffset = RING_CIRCUMFERENCE * (1 - progress.pct / 100);
            const isBehind = progress.status === 'Behind' || progress.status === 'Overdue';
            const statusText = goal.target_date
              ? `Due ${goal.target_date} · ${progress.status.toLowerCase()}`
              : progress.status === 'Done'
                ? 'No end date · done'
                : 'No end date · your own pace';

            return (
              <Card key={goal.id} lift className="flex flex-col gap-2">
                <div className="flex gap-4 items-center mb-2">
                  <div
                    role="img"
                    aria-label={`${progress.pct} percent complete`}
                    className="relative w-[78px] h-[78px] flex-none"
                  >
                    <svg
                      width="78"
                      height="78"
                      viewBox="0 0 78 78"
                      aria-hidden="true"
                      fill="none"
                      strokeWidth="7"
                      className="-rotate-90"
                    >
                      <circle cx="39" cy="39" r="34" stroke="var(--color-ring-track)" />
                      <circle
                        className="ring-anim"
                        cx="39"
                        cy="39"
                        r="34"
                        stroke="var(--color-olive)"
                        strokeLinecap="round"
                        strokeDasharray={RING_CIRCUMFERENCE}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <div className="font-serif absolute inset-0 flex items-center justify-center text-[20px] text-forest">
                      {progress.pct}%
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-1">
                      <h2 className="m-0 font-serif text-[22px] leading-[1.15] text-forest">
                        {goal.name}
                      </h2>
                      <button
                        type="button"
                        aria-label={`Edit ${goal.name}`}
                        onClick={() => {
                          setEditingGoal(goal);
                          setFormOpen(true);
                        }}
                        className="w-11 h-11 -mt-2 -mr-2 flex-none border-0 bg-transparent text-forest-soft hover:text-forest flex items-center justify-center cursor-pointer rounded-full"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div
                      className={[
                        'font-ui text-xs font-bold mt-1',
                        isBehind ? 'text-miss' : 'text-forest-muted',
                      ].join(' ')}
                    >
                      {statusText}
                    </div>
                  </div>
                </div>

                <div>
                  {goal.milestones.map((m) => {
                    const isDone = m.done_on !== null;
                    return (
                      <div key={m.id} className="flex items-center border-t border-border">
                        <button
                          type="button"
                          onClick={() =>
                            toggleMilestoneMutation.mutate({ milestoneId: m.id, done: !isDone })
                          }
                          className="flex-1 min-h-[44px] flex items-center gap-3 border-0 bg-transparent p-0 text-left font-ui text-sm font-bold text-forest cursor-pointer"
                        >
                          <span
                            className={[
                              'w-[22px] h-[22px] flex-none rounded-[8px] border-2 border-olive flex items-center justify-center',
                              isDone ? 'bg-olive text-ivory' : 'bg-transparent text-transparent',
                            ].join(' ')}
                          >
                            <Check className="w-[13px] h-[13px]" strokeWidth={4} aria-hidden="true" />
                          </span>
                          <span className={isDone ? 'line-through text-forest-soft' : ''}>
                            {m.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${m.title}`}
                          onClick={() => deleteMilestoneMutation.mutate(m.id)}
                          className="w-11 h-11 flex-none border-0 bg-transparent text-forest-soft hover:text-miss text-lg cursor-pointer rounded-full"
                        >
                          &times;
                        </button>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => handleAddSub(e, goal.id)}
                  className="flex gap-2 mt-2 pt-2 border-t border-border"
                >
                  <input
                    type="text"
                    value={drafts[goal.id] ?? ''}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [goal.id]: e.target.value }))
                    }
                    aria-label={`New sub task for ${goal.name}`}
                    maxLength={80}
                    placeholder="Add a sub task"
                    className="flex-1 min-w-0 h-11 box-border border border-border bg-white text-forest rounded-full px-4 text-sm"
                  />
                  <Button type="submit" variant="outline" className="min-h-[44px] px-4">
                    Add
                  </Button>
                </form>
              </Card>
            );
          })}
        </motion.div>
      )}

      <GoalFormSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        goal={editingGoal}
      />
    </div>
  );
}
