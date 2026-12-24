import { Button } from './Button';
import { Sheet } from './Sheet';

export interface ConfirmSheetProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  pending?: boolean;
}

export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Delete',
  pending = false,
}: ConfirmSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="m-0 text-sm text-[var(--mut)]">{description}</p>
      <Button
        type="button"
        variant="danger"
        fullWidth
        disabled={pending}
        onClick={onConfirm}
      >
        {pending ? 'Working...' : confirmLabel}
      </Button>
      <Button type="button" variant="ghost" fullWidth onClick={onClose}>
        Cancel
      </Button>
    </Sheet>
  );
}
