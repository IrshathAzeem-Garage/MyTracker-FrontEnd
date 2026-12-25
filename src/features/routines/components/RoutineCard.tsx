import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Check, X } from 'lucide-react';
import type { Habit, HabitLog } from '../../../domain/streak';
import { getRoutineIconMeta } from '../icons';

export interface RoutineCardProps {
  habit: Habit;
  log: HabitLog | undefined;
  streakCount?: number;
  onToggleDone: () => void;
  onAskMiss: () => void;
  onEdit: () => void;
}

const SWIPE_THRESHOLD = 80;
const MAX_DRAG = 120;
const RING_CIRCUMFERENCE = 150.8;
const SPARK_COLORS = ['var(--color-olive)', 'var(--color-gold)', 'var(--color-success-ring)'] as const;

export function RoutineCard({
  habit,
  log,
  streakCount,
  onToggleDone,
  onAskMiss,
  onEdit,
}: RoutineCardProps) {
  const [dx, setDx] = useState(0);
  const [justDone, setJustDone] = useState(false);
  const dragStart = useRef<{ x: number; moved: boolean } | null>(null);
  const prevStatus = useRef(log?.status);

  const done = log?.status === 'done';
  const missed = log?.status === 'missed';
  const meta = getRoutineIconMeta(habit.icon);
  const Icon = meta.Icon;

  useEffect(() => {
    if (prevStatus.current !== 'done' && log?.status === 'done') {
      setJustDone(true);
      const t = window.setTimeout(() => setJustDone(false), 850);
      prevStatus.current = log?.status;
      return () => window.clearTimeout(t);
    }
    prevStatus.current = log?.status;
  }, [log?.status]);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStart.current = { x: e.clientX, moved: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!dragStart.current) return;
    const rawDx = e.clientX - dragStart.current.x;
    const clamped = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, rawDx));
    if (Math.abs(clamped) < 8 && !dragStart.current.moved) return;
    if (!dragStart.current.moved) {
      dragStart.current.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setDx(clamped);
  };

  const onPointerEnd = () => {
    const finalDx = dx;
    dragStart.current = null;
    setDx(0);
    if (finalDx > SWIPE_THRESHOLD) {
      if (!done) onToggleDone();
    } else if (finalDx < -SWIPE_THRESHOLD) {
      onAskMiss();
    }
  };

  const subtitle = done
    ? 'Completed · +10 points'
    : missed
      ? `Missed: ${log?.miss_reason ?? ''}`
      : streakCount && streakCount > 0
        ? `${habit.time_of_day === 'anytime' ? 'Anytime' : habit.time_of_day} · ${streakCount} day streak`
        : 'Pending';

  return (
    <article
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      className="card-lift relative touch-pan-y select-none flex items-center gap-3.5 p-3.5 rounded-[26px] shadow-[0_8px_22px_rgba(52,67,51,0.07)]"
      style={{
        background: meta.bgVar,
        border: `1px solid ${done ? 'var(--color-success-ring)' : missed ? 'var(--color-miss-border)' : meta.borderVar}`,
        transform: dx ? `translateX(${dx}px)` : undefined,
        transition: dx ? 'none' : 'transform 0.35s cubic-bezier(.34,1.56,.64,1), box-shadow 0.3s ease',
      }}
    >
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${habit.name}`}
        className="relative w-[54px] h-[54px] flex-none border-0 bg-transparent p-0 flex items-center justify-center cursor-pointer"
      >
        <svg
          width="54"
          height="54"
          viewBox="0 0 54 54"
          aria-hidden="true"
          fill="none"
          strokeWidth="4"
          className="absolute -rotate-90"
        >
          <circle cx="27" cy="27" r="24" stroke="rgba(52,67,51,0.12)" />
          <circle
            className="ring-anim"
            cx="27"
            cy="27"
            r="24"
            stroke="var(--color-olive)"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={done ? 0 : RING_CIRCUMFERENCE}
          />
        </svg>
        <Icon className="w-[22px] h-[22px] text-forest" strokeWidth={1.8} aria-hidden="true" />
      </button>

      <div className="flex-1 min-w-0 font-ui">
        <button
          type="button"
          onClick={onEdit}
          className="border-0 bg-transparent p-0 text-left text-[15px] font-extrabold text-forest truncate block w-full cursor-pointer"
        >
          {habit.name}
        </button>
        <div className="text-[12px] font-semibold text-forest-body truncate mt-0.5">
          {subtitle}
        </div>
      </div>

      <button
        type="button"
        onClick={onAskMiss}
        aria-label={`Mark ${habit.name} missed`}
        aria-pressed={missed}
        className={[
          'w-11 h-11 flex-none border-0 rounded-full flex items-center justify-center cursor-pointer active:scale-92 transition-colors',
          missed ? 'bg-miss text-white' : 'bg-forest/7 text-miss-muted hover:bg-forest/12',
        ].join(' ')}
      >
        <X className="w-[15px] h-[15px]" strokeWidth={2.4} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onToggleDone}
        aria-label={`Mark ${habit.name} done`}
        aria-pressed={done}
        className={[
          justDone ? 'pop-anim' : '',
          'w-11 h-11 flex-none border-[1.5px] border-olive rounded-full flex items-center justify-center cursor-pointer active:scale-92 transition-colors',
          done ? 'bg-olive text-white' : 'bg-transparent text-olive hover:bg-olive/10',
        ].join(' ')}
      >
        <Check className="w-[18px] h-[18px]" strokeWidth={3} aria-hidden="true" />
      </button>

      {justDone &&
        Array.from({ length: 10 }, (_, k) => (
          <span
            key={k}
            aria-hidden="true"
            className="burst-dot"
            style={
              {
                background: SPARK_COLORS[k % 3],
                '--x': `${Math.round(Math.cos(k * 0.628) * 46)}px`,
                '--y': `${Math.round(Math.sin(k * 0.628) * 40)}px`,
              } as React.CSSProperties
            }
          />
        ))}
    </article>
  );
}
