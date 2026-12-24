import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Sheet } from '../../../components/ui/Sheet';
import { useAddReason, useReasons } from '../hooks';
import { reasonSchema } from '../schema';

const DEFAULT_MISS_CHIPS = ['No time', 'Forgot', 'Tired', 'Health', 'Travel'];
const DEFAULT_SLIP_CHIPS = ['Stress', 'Boredom', 'Friends', 'Late night', 'Hungry'];

export interface ReasonSheetProps {
  open: boolean;
  kind: 'miss' | 'slip';
  onClose: () => void;
  onSelect: (reason: string) => void;
}

export function ReasonSheet({ open, kind, onClose, onSelect }: ReasonSheetProps) {
  const { data: savedReasons = [] } = useReasons();
  const addReasonMutation = useAddReason();
  const [custom, setCustom] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setCustom('');
      setError('');
    }
  }, [open]);

  const base = kind === 'slip' ? DEFAULT_SLIP_CHIPS : DEFAULT_MISS_CHIPS;
  const customForKind = savedReasons
    .filter((r) => r.kind === kind)
    .map((r) => r.label);

  const chips: string[] = [];
  for (const label of [...base, ...customForKind]) {
    if (!chips.some((c) => c.toLowerCase() === label.toLowerCase())) {
      chips.push(label);
    }
  }

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = reasonSchema.safeParse({ label: custom });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a reason.');
      return;
    }
    const label = parsed.data.label;
    const exists = chips.some((c) => c.toLowerCase() === label.toLowerCase());
    if (!exists) {
      addReasonMutation.mutate({ kind, label });
    }
    onSelect(label);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={kind === 'slip' ? 'What triggered it?' : 'Why did you miss it?'}
    >
      <div className="grid grid-cols-2 gap-2">
        {chips.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => onSelect(chip)}
            className="min-h-[48px] border border-[var(--line)] rounded-[10px] bg-[var(--card)] text-[var(--ink)] font-bold text-sm px-3 cursor-pointer active:scale-94 transition-transform"
          >
            {chip}
          </button>
        ))}
      </div>

      <form onSubmit={handleCustomSubmit} noValidate className="flex flex-col gap-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            maxLength={40}
            aria-label="Your own reason"
            placeholder="Type your own reason"
            className="flex-1 min-w-0 h-12 box-border border border-[var(--line)] rounded-[10px] px-3 text-[15px] bg-[var(--card)] text-[var(--ink)] focus:outline-2 focus:outline-[var(--pri)]"
          />
          <Button type="submit" className="min-h-[48px] rounded-[10px] shadow-none bg-[var(--pri)]">
            Add
          </Button>
        </div>
        {error && (
          <div role="alert" className="text-[13px] font-medium text-[#C65B55]">
            {error}
          </div>
        )}
      </form>

      <Button type="button" variant="ghost" fullWidth onClick={onClose}>
        Cancel
      </Button>
    </Sheet>
  );
}
