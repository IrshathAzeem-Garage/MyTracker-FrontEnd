import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Sheet } from '../../../components/ui/Sheet';
import type { User } from '../api';
import { useLogout } from '../../auth/hooks';
import { useUpdateDisplayName } from '../hooks';
import { displayNameSchema } from '../schema';

export interface EditProfileSheetProps {
  open: boolean;
  onClose: () => void;
  user: User;
}

export function EditProfileSheet({ open, onClose, user }: EditProfileSheetProps) {
  const [name, setName] = useState(user.display_name);
  const [validationError, setValidationError] = useState('');
  const updateMutation = useUpdateDisplayName();
  const logout = useLogout();

  useEffect(() => {
    if (open) {
      setName(user.display_name);
      setValidationError('');
      updateMutation.reset();
    }
  }, [open, user.display_name]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError('');
    const parsed = displayNameSchema.safeParse({ display_name: name });
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Enter a display name.');
      return;
    }
    try {
      await updateMutation.mutateAsync(parsed.data.display_name);
      onClose();
    } catch {
      // Handled via updateMutation.error
    }
  };

  const errorMessage =
    validationError ||
    (updateMutation.error instanceof Error ? updateMutation.error.message : '');

  return (
    <Sheet open={open} onClose={onClose} title="Edit profile">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-[13px] text-[var(--mut)]">
          Display name
          <input
            type="text"
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-12 w-full box-border border border-[var(--line)] rounded-[10px] px-3 text-[15px] text-[var(--ink)] bg-[var(--card)] focus:outline-2 focus:outline-[var(--pri)]"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] text-[var(--mut)]">
          Email
          <input
            type="email"
            value={user.email}
            readOnly
            className="h-12 w-full box-border border border-[var(--line)] rounded-[10px] px-3 text-[15px] text-[var(--mut)] bg-[var(--bg)]"
          />
        </label>

        {errorMessage && (
          <div role="alert" className="text-[13px] font-medium text-[#C65B55]">
            {errorMessage}
          </div>
        )}

        <Button
          type="submit"
          fullWidth
          className="min-h-[48px] rounded-[10px] shadow-none bg-[var(--pri)]"
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? 'Saving...' : 'Save'}
        </Button>

        <Button
          type="button"
          variant="danger"
          fullWidth
          className="rounded-[10px]"
          onClick={() => {
            onClose();
            logout();
          }}
        >
          Sign out
        </Button>

        <Button type="button" variant="ghost" fullWidth onClick={onClose}>
          Cancel
        </Button>
      </form>
    </Sheet>
  );
}
