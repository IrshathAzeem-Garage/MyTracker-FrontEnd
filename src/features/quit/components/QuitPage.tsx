import { useState } from 'react';
import { motion } from 'motion/react';
import { Pencil } from 'lucide-react';
import { PageHeader, useAppLayout } from '../../../app/AppLayout';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { getAppDay } from '../../../domain/day';
import { computeQuitStats, type QuitHabit } from '../../../domain/quit';
import { ReasonSheet } from '../../routines/components/ReasonSheet';
import { useQuits, useRecordSlip } from '../hooks';
import { QuitFormSheet } from './QuitFormSheet';

export function QuitPage() {
  const { wide } = useAppLayout();
  const today = getAppDay();
  const quitsQuery = useQuits();
  const slipMutation = useRecordSlip();

  const [formOpen, setFormOpen] = useState(false);
  const [editingQuit, setEditingQuit] = useState<QuitHabit | null>(null);
  const [slipTargetId, setSlipTargetId] = useState<string | null>(null);

  const quits = quitsQuery.data ?? [];

  const handleOpenAdd = () => {
    setEditingQuit(null);
    setFormOpen(true);
  };

  const handleSelectTrigger = (trigger: string) => {
    if (!slipTargetId) return;
    slipMutation.mutate({ quitId: slipTargetId, day: today, trigger });
    setSlipTargetId(null);
  };

  return (
    <>
      <PageHeader
        title="Quit habits"
        action={
          <Button onClick={handleOpenAdd}>
            {wide ? 'Add habit' : '+ Add habit'}
          </Button>
        }
      />

      {quitsQuery.isLoading && (
        <Card>
          <div className="text-sm font-semibold text-[var(--mut)]">Loading quit habits...</div>
        </Card>
      )}

      {quitsQuery.isError && (
        <Card>
          <div className="text-sm font-bold text-[#C65B55]">
            Could not load quit habits. Please try again.
          </div>
          <Button variant="outline" className="mt-3" onClick={() => quitsQuery.refetch()}>
            Retry
          </Button>
        </Card>
      )}

      {!quitsQuery.isLoading && !quitsQuery.isError && quits.length === 0 && (
        <Card className="text-center py-8 flex flex-col items-center gap-3">
          <div className="font-extrabold text-[16px] text-[var(--ink)]">
            No quit habits yet
          </div>
          <p className="m-0 text-[13px] text-[var(--mut)] max-w-[300px]">
            Track clean days toward milestones for anything you are stepping away from.
          </p>
          <Button onClick={handleOpenAdd}>Add habit</Button>
        </Card>
      )}

      {!quitsQuery.isLoading && !quitsQuery.isError && quits.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-3.5"
        >
          {quits.map((q) => {
            const stats = computeQuitStats(q, today);
            const latestSlip =
              q.slips.length > 0
                ? [...q.slips].sort((a, b) => b.slip_date.localeCompare(a.slip_date))[0]
                : null;
            const deg = Math.min(360, (stats.daysClean / stats.nextMilestone) * 360);

            return (
              <Card
                key={q.id}
                lift
                className="text-center flex flex-col items-center gap-2.5 p-[22px] relative"
              >
                <button
                  type="button"
                  aria-label={`Edit ${q.name}`}
                  onClick={() => {
                    setEditingQuit(q);
                    setFormOpen(true);
                  }}
                  className="absolute top-3.5 right-3.5 w-10 h-10 border-0 bg-transparent text-[var(--mut)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
                >
                  <Pencil className="w-4 h-4" aria-hidden="true" />
                </button>

                <div className="font-extrabold text-[16px] text-[var(--ink)] pr-8 pl-8">
                  {q.name}
                </div>

                <div
                  className="w-[150px] h-[150px] rounded-full flex items-center justify-center"
                  style={{
                    background: `conic-gradient(#2A8F70 ${deg}deg, var(--sage) 0)`,
                  }}
                >
                  <div className="w-[122px] h-[122px] rounded-full bg-[var(--card)] flex flex-col items-center justify-center">
                    <div className="text-[44px] font-extrabold leading-none text-[var(--ink)]">
                      {stats.daysClean}
                    </div>
                    <div className="text-[12px] text-[var(--mut)] font-bold mt-1">
                      days clean
                    </div>
                  </div>
                </div>

                <div className="text-[13px] font-extrabold text-[var(--pri)]">
                  {stats.daysToNext} {stats.daysToNext === 1 ? 'day' : 'days'} to the{' '}
                  {stats.nextMilestone}-day mark
                </div>

                <div className="text-[12px] text-[var(--mut)]">
                  Best {stats.bestRun} {stats.bestRun === 1 ? 'day' : 'days'}
                  {latestSlip ? ` · Last trigger: ${latestSlip.trigger}` : ''}
                </div>

                <Button
                  variant="outline"
                  className="text-[#C65B55]"
                  onClick={() => setSlipTargetId(q.id)}
                >
                  I slipped
                </Button>
              </Card>
            );
          })}
        </motion.div>
      )}

      <QuitFormSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        quit={editingQuit}
      />

      <ReasonSheet
        open={slipTargetId !== null}
        kind="slip"
        onClose={() => setSlipTargetId(null)}
        onSelect={handleSelectTrigger}
      />
    </>
  );
}
