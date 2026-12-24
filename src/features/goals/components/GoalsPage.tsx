import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Check, Pencil } from 'lucide-react';
import { PageHeader, useAppLayout } from '../../../app/AppLayout';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { getAppDay } from '../../../domain/day';
import { computeGoalProgress, type Goal, type GoalStatus } from '../../../domain/goals';
import {
  useAddMilestone,
  useDeleteMilestone,
  useGoals,
  useToggleMilestone,
} from '../hooks';
import { milestoneSchema } from '../schema';
import { GoalFormSheet } from './GoalFormSheet';

function statusColor(status: GoalStatus): string {
  switch (status) {
    case 'Done':
    case 'On track':
      return '#2A8F70';
    case 'Behind':
    case 'Overdue':
      return '#C65B55';
    case 'Open goal':
      return 'var(--pri)';
  }
}

export function GoalsPage() {
  const { wide } = useAppLayout();
  const today = getAppDay();
  const goalsQuery = useGoals();
  const addMilestoneMutation = useAddMilestone();
  const toggleMilestoneMutation = useToggleMilestone();
  const deleteMilestoneMutation = useDeleteMilestone();

  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const goals = goalsQuery.data ?? [];
  const noneFinished = !goals.some(
    (g) => g.milestones.length > 0 && g.milestones.every((m) => m.done_on !== null),
  );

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
    <>
      <PageHeader
        title="Goals"
        action={
          <Button onClick={handleOpenAdd}>
            {wide ? 'Add goal' : '+ Add goal'}
          </Button>
        }
      />

      {goalsQuery.isLoading && (
        <Card>
          <div className="text-sm font-semibold text-[var(--mut)]">Loading goals...</div>
        </Card>
      )}

      {goalsQuery.isError && (
        <Card>
          <div className="text-sm font-bold text-[#C65B55]">
            Could not load goals. Please try again.
          </div>
          <Button variant="outline" className="mt-3" onClick={() => goalsQuery.refetch()}>
            Retry
          </Button>
        </Card>
      )}

      {!goalsQuery.isLoading && !goalsQuery.isError && goals.length === 0 && (
        <Card className="text-center py-8 flex flex-col items-center gap-3">
          <div className="font-extrabold text-[16px] text-[var(--ink)]">No goals yet</div>
          <p className="m-0 text-[13px] text-[var(--mut)] max-w-[300px]">
            Set a goal with optional target date and break it into small sub tasks.
          </p>
          <Button onClick={handleOpenAdd}>Add goal</Button>
        </Card>
      )}

      {!goalsQuery.isLoading && !goalsQuery.isError && goals.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-3.5"
        >
          {goals.map((goal) => {
            const progress = computeGoalProgress(goal, today);
            const c = statusColor(progress.status);
            const pace = goal.target_date
              ? `Expected by today: ${progress.expectedPct}%`
              : progress.daysSinceLast !== null
                ? `No deadline. ${progress.daysSinceLast} ${progress.daysSinceLast === 1 ? 'day' : 'days'} since last step.`
                : 'No deadline. Move at your own pace.';

            return (
              <Card key={goal.id} lift className="flex flex-col gap-3">
                <div className="flex items-center gap-3.5">
                  <div
                    role="img"
                    aria-label={`${progress.pct} percent complete`}
                    className="w-[72px] h-[72px] flex-none rounded-full flex items-center justify-center"
                    style={{
                      background: `conic-gradient(var(--pri) ${progress.pct * 3.6}deg, var(--sage) 0)`,
                    }}
                  >
                    <div className="w-[56px] h-[56px] rounded-full bg-[var(--card)] text-[15px] font-extrabold flex items-center justify-center">
                      {progress.pct}%
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-extrabold text-[16px] text-[var(--ink)] truncate">
                        {goal.name}
                      </div>
                      <button
                        type="button"
                        aria-label={`Edit ${goal.name}`}
                        onClick={() => {
                          setEditingGoal(goal);
                          setFormOpen(true);
                        }}
                        className="w-9 h-9 -mt-1 -mr-1 flex-none border-0 bg-transparent text-[var(--mut)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="text-[12px] text-[var(--mut)]">
                      {goal.target_date ? `Due ${goal.target_date}` : 'No date'}
                    </div>
                    <span
                      className="inline-block mt-1.5 text-[11px] font-extrabold bg-[var(--soft)] rounded-full px-2.5 py-[5px]"
                      style={{ color: c }}
                    >
                      {progress.status}
                    </span>
                  </div>
                </div>

                <div className="text-[12px] text-[var(--mut)]">{pace}</div>

                <div>
                  {goal.milestones.map((m) => {
                    const isDone = m.done_on !== null;
                    return (
                      <div key={m.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            toggleMilestoneMutation.mutate({ milestoneId: m.id, done: !isDone })
                          }
                          className="flex-1 min-h-[44px] flex items-center gap-3 border-0 bg-transparent p-0 text-left text-[var(--ink)] text-sm font-semibold cursor-pointer"
                        >
                          <span
                            className="w-[22px] h-[22px] rounded-[8px] border-2 flex-none flex items-center justify-center text-white"
                            style={{
                              borderColor: isDone ? '#2A8F70' : 'var(--line)',
                              background: isDone ? '#2A8F70' : 'transparent',
                            }}
                          >
                            {isDone && <Check className="w-3.5 h-3.5" strokeWidth={4} aria-hidden="true" />}
                          </span>
                          <span className={isDone ? 'line-through text-[var(--mut)]' : ''}>
                            {m.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${m.title}`}
                          onClick={() => deleteMilestoneMutation.mutate(m.id)}
                          className="w-11 h-11 flex-none border-0 bg-transparent text-[var(--mut)] text-xl cursor-pointer"
                        >
                          &times;
                        </button>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => handleAddSub(e, goal.id)}
                  className="flex gap-2 mt-auto"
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
                    className="flex-1 min-w-0 h-11 box-border border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] rounded-[14px] px-3 text-sm"
                  />
                  <Button type="submit" variant="outline" className="min-h-[44px]">
                    Add
                  </Button>
                </form>
              </Card>
            );
          })}

          {noneFinished && (
            <div className="border-[1.5px] border-dashed border-[var(--line)] rounded-[22px] px-5 py-7 text-center self-start">
              <div className="font-extrabold text-[var(--ink)]">No finished goals yet</div>
              <div className="text-[13px] text-[var(--mut)] mt-1">
                Complete every milestone and it will grow here.
              </div>
            </div>
          )}
        </motion.div>
      )}

      <GoalFormSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        goal={editingGoal}
      />
    </>
  );
}
