import { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useScrollControl } from '../../../app/scrollContext';
import { parseYmdUtc } from '../../../domain/day';
import type { HonorMedal } from '../../../domain/honor';
import { MedalArtwork } from './MedalArtwork';

function formatEarnedDate(ymd: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(parseYmdUtc(ymd));
}

function downloadMedalCard(medal: HonorMedal) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Forest background
  ctx.fillStyle = '#344333';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header
  ctx.fillStyle = '#E8D5B5';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MEDAL UNLOCKED', 450, 140);

  // Sunburst rays
  ctx.save();
  ctx.translate(450, 460);
  ctx.fillStyle = 'rgba(102, 118, 83, 0.75)';
  for (let i = 0; i < 20; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 20);
    ctx.fillRect(-10, -240, 20, 64);
    ctx.restore();
  }

  // Ribbons
  ctx.fillStyle = '#667653';
  ctx.beginPath();
  ctx.moveTo(-55, 80);
  ctx.lineTo(-90, 210);
  ctx.lineTo(-42, 180);
  ctx.lineTo(-14, 215);
  ctx.lineTo(0, 95);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(55, 80);
  ctx.lineTo(90, 210);
  ctx.lineTo(42, 180);
  ctx.lineTo(14, 215);
  ctx.lineTo(0, 95);
  ctx.closePath();
  ctx.fill();

  // Outer ring & inner disc
  ctx.fillStyle = '#8A6B32';
  ctx.beginPath();
  ctx.arc(0, 0, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E8D5B5';
  ctx.beginPath();
  ctx.arc(0, 0, 98, 0, Math.PI * 2);
  ctx.fill();

  // Center mark
  ctx.fillStyle = '#344333';
  ctx.font = '700 68px "DM Serif Display", Georgia, serif';
  ctx.textBaseline = 'middle';
  const mark =
    medal.category === 'discipline' ? '★' : medal.category === 'achiever' ? '⚑' : '⛨';
  ctx.fillText(mark, 0, 4);
  ctx.restore();

  // Title, line, date
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F8F7F0';
  ctx.font = '400 72px "DM Serif Display", Georgia, serif';
  ctx.fillText(medal.name, 450, 790);

  ctx.fillStyle = '#E8D5B5';
  ctx.font = 'italic 34px "DM Serif Display", Georgia, serif';
  ctx.fillText(medal.celebrationLine, 450, 865);

  if (medal.earnedOn) {
    ctx.fillStyle = '#F8F7F0';
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Earned on ${formatEarnedDate(medal.earnedOn)}`, 450, 940);
  }

  ctx.fillStyle = 'rgba(248, 247, 240, 0.65)';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('LOCKED IN · DISCIPLINE OVER MOTIVATION.', 450, 1110);

  const link = document.createElement('a');
  link.download = `${medal.name.toLowerCase().replace(/\s+/g, '-')}-medal.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function UnlockCelebrationModal({
  medal,
  onDismiss,
}: {
  medal: HonorMedal | null;
  onDismiss: () => void;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const { lockScroll, unlockScroll } = useScrollControl();

  useEffect(() => {
    if (!medal) return;
    lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKey);
    };
  }, [medal, onDismiss, lockScroll, unlockScroll]);

  if (!medal) return null;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-medal-title"
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-forest text-ivory px-6 py-8 text-center"
    >
      <div className="w-full max-w-[380px] flex flex-col items-center">
        <div className="font-ui text-xs font-extrabold tracking-[0.22em] uppercase text-champagne">
          MEDAL UNLOCKED
        </div>

        <motion.div
          key={medal.id}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -36, scale: 0.8 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : { type: 'spring', stiffness: 320, damping: 22 }
          }
          className="mt-7 mb-5"
        >
          <MedalArtwork category={medal.category} earned size={210} sunburst />
        </motion.div>

        <h2
          id="unlock-medal-title"
          className="m-0 font-serif text-[44px] leading-tight text-ivory"
        >
          {medal.name}
        </h2>

        <p className="m-0 mt-2 font-serif italic text-[20px] text-champagne">
          {medal.celebrationLine}
        </p>

        {medal.earnedOn && (
          <div className="mt-3 font-ui text-xs font-bold text-ivory/85">
            Earned on {formatEarnedDate(medal.earnedOn)}
          </div>
        )}

        <div className="mt-10 w-full flex flex-col gap-3">
          <button
            type="button"
            onClick={onDismiss}
            className="w-full min-h-[52px] rounded-full bg-champagne text-forest font-ui font-extrabold text-[15px] border-0 cursor-pointer transition-transform active:scale-97 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-gold"
          >
            Add to my wall
          </button>

          <button
            type="button"
            onClick={() => downloadMedalCard(medal)}
            className="w-full min-h-[52px] rounded-full bg-transparent text-ivory font-ui font-bold text-[15px] border border-ivory/35 cursor-pointer transition-colors hover:border-ivory/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-gold"
          >
            Save as image
          </button>
        </div>
      </div>
    </motion.div>
  );
}
