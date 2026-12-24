import { useRef, useState, type PointerEvent } from 'react';
import { Check, Minus, X } from 'lucide-react';
import type { Habit, HabitLog } from '../../../domain/streak';
import { getRoutineIconMeta } from '../icons';

export interface RoutineCardProps {
  habit: Habit;
  log: HabitLog | undefined;
  recent7: ('done' | 'missed' | 'pending')[];
  onToggleDone: () => void;
  onAskMiss: () => void;
  onEdit: () => void;
}

const SWIPE_THRESHOLD = 80;
const MAX_DRAG = 130;

export function RoutineCard({
  habit,
  log,
  recent7,
  onToggleDone,
  onAskMiss,
  onEdit,
}: RoutineCardProps) {
  const [dx, setDx] = useState(0);
  const dragStart = useRef<{ x: number; moved: boolean } | null>(null);

  const done = log?.status === 'done';
  const missed = log?.status === 'missed';
  const meta = getRoutineIconMeta(habit.icon);
  const Icon = meta.Icon;

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStart.current = { x: e.clientX, moved: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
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

  const underBg = dx > 0 ? '#27845D' : dx < 0 ? '#C65B55' : 'transparent';
  const borderColor = done ? '#2A8F70' : missed ? '#C65B55' : 'var(--line)';

  return (
    <div
      className="card-lift relative rounded-[20px] overflow-hidden"
      style={{ background: underBg }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-between px-[22px] text-white font-extrabold text-[13px]"
      >
        <span>Done</span>
        <span>Missed</span>
      </div>

      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        className="relative touch-pan-y select-none bg-[var(--card)] rounded-[20px] p-3 flex items-center gap-3"
        style={{
          border: `1px solid ${borderColor}`,
          transform: `translateX(${dx}px)`,
          transition: dx ? 'none' : 'transform 0.4s cubic-bezier(.34,1.56,.64,1)',
        }}
      >
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${habit.name}`}
          className="w-[46px] h-[46px] flex-none rounded-[15px] border-0 flex items-center justify-center cursor-pointer"
          style={{ background: meta.tint, color: meta.hue }}
        >
          <Icon className="w-[22px] h-[22px]" aria-hidden="true" />
        </button>

        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={onEdit}
            className="border-0 bg-transparent p-0 text-left font-extrabold text-[14px] text-[var(--ink)] truncate block w-full cursor-pointer"
          >
            {habit.name}
          </button>
          <div className="text-[12px] text-[var(--mut)] truncate">
            {done ? 'Completed' : missed ? `Missed: ${log?.miss_reason ?? ''}` : 'Pending'}
          </div>
          <div role="img" aria-label="Last 7 days" className="flex gap-1 mt-[7px]">
            {recent7.map((status, idx) =>
              status === 'done' ? (
                <Check key={idx} className="w-[11px] h-[11px] text-[#2A8F70]" strokeWidth={4} aria-hidden="true" />
              ) : status === 'missed' ? (
                <X key={idx} className="w-[11px] h-[11px] text-[#C65B55]" strokeWidth={4} aria-hidden="true" />
              ) : (
                <Minus key={idx} className="w-[11px] h-[11px] text-[#858982]" strokeWidth={4} aria-hidden="true" />
              ),
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onAskMiss}
          aria-label={`Mark ${habit.name} missed`}
          className="w-11 h-11 flex-none border-0 rounded-[14px] flex items-center justify-center cursor-pointer active:scale-94 transition-transform"
          style={{
            background: missed ? '#C65B55' : 'transparent',
            color: missed ? '#FFFFFF' : 'var(--mut)',
          }}
        >
          <X className="w-4 h-4" strokeWidth={2.8} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleDone}
          aria-label={`Mark ${habit.name} done`}
          className="w-11 h-11 flex-none border-0 rounded-[14px] flex items-center justify-center cursor-pointer active:scale-94 transition-transform"
          style={{
            background: done ? '#2A8F70' : 'var(--soft)',
            color: done ? '#FFFFFF' : 'var(--pri)',
          }}
        >
          <Check className="w-[18px] h-[18px]" strokeWidth={3} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
