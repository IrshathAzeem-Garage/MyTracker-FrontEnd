import { useState } from 'react';
import { motion } from 'motion/react';
import { Pencil } from 'lucide-react';
import { PageHeader } from '../../../app/AppLayout';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { getAppDay } from '../../../domain/day';
import { computeQuitStats, type QuitHabit } from '../../../domain/quit';
import { ReasonSheet } from '../../routines/components/ReasonSheet';
import { useQuits, useRecordSlip } from '../hooks';
import { QuitFormSheet } from './QuitFormSheet';

const RING_CIRCUMFERENCE = 263.9;

export function QuitPage() {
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
    <div className="flex flex-col gap-4 min-w-0">
      <PageHeader
        title="Letting go"
        subtitle="Every clean day counts."
        action={<Button onClick={handleOpenAdd}>Add habit</Button>}
      />

      {quitsQuery.isLoading && (
        <div className="grid grid-cols-1 min-[900px]:grid-cols-3 gap-[18px]">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-[136px] animate-pulse bg-light-sage">
              <span className="sr-only">Loading habit</span>
            </Card>
          ))}
        </div>
      )}

      {quitsQuery.isError && (
        <Card>
          <div className="text-sm font-bold text-miss">
            Could not load habits. Please try again.
          </div>
          <Button variant="outline" className="mt-3" onClick={() => quitsQuery.refetch()}>
            Retry
          </Button>
        </Card>
      )}

      {!quitsQuery.isLoading && !quitsQuery.isError && quits.length === 0 && (
        <Card className="text-center py-10 flex flex-col items-center gap-3">
          <div className="font-serif text-[24px] text-forest">Nothing here yet</div>
          <p className="m-0 text-sm text-forest-body max-w-[320px]">
            Track clean days toward milestones for anything you are letting go of.
          </p>
          <Button onClick={handleOpenAdd}>Add habit</Button>
        </Card>
      )}

      {!quitsQuery.isLoading && !quitsQuery.isError && quits.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="grid grid-cols-1 min-[900px]:grid-cols-3 gap-[18px] items-start"
        >
          {quits.map((q) => {
            const stats = computeQuitStats(q, today);
            const ringOffset =
              RING_CIRCUMFERENCE * (1 - Math.min(1, stats.daysClean / stats.nextMilestone));

            return (
              <Card key={q.id} lift className="flex items-center gap-4 relative">
                <div
                  role="img"
                  aria-label={`${stats.daysClean} days clean`}
                  className="relative w-[96px] h-[96px] flex-none"
                >
                  <svg
                    width="96"
                    height="96"
                    viewBox="0 0 96 96"
                    aria-hidden="true"
                    fill="none"
                    strokeWidth="8"
                    className="-rotate-90"
                  >
                    <circle cx="48" cy="48" r="42" stroke="var(--color-pale-champagne)" />
                    <circle
                      className="ring-anim"
                      cx="48"
                      cy="48"
                      r="42"
                      stroke="var(--color-olive)"
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <div className="font-serif text-[32px] leading-none text-forest">
                      {stats.daysClean}
                    </div>
                    <div className="font-ui text-[10px] font-bold text-forest-soft">days</div>
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-1">
                    <h2 className="m-0 font-serif text-[21px] leading-tight text-forest truncate">
                      {q.name}
                    </h2>
                    <button
                      type="button"
                      aria-label={`Edit ${q.name}`}
                      onClick={() => {
                        setEditingQuit(q);
                        setFormOpen(true);
                      }}
                      className="w-11 h-11 -mt-2 -mr-2 flex-none border-0 bg-transparent text-forest-soft hover:text-forest flex items-center justify-center cursor-pointer rounded-full"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="font-ui text-xs font-bold text-forest-muted mt-0.5">
                    {stats.daysToNext} {stats.daysToNext === 1 ? 'day' : 'days'} to the{' '}
                    {stats.nextMilestone} day badge
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlipTargetId(q.id)}
                    className="min-h-[44px] mt-2 border border-miss-border rounded-full bg-transparent text-miss font-ui text-xs font-bold px-4 cursor-pointer active:scale-92 transition-transform"
                  >
                    I slipped
                  </button>
                </div>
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
    </div>
  );
}
