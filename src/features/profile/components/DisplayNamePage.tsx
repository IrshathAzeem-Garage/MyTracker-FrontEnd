import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { BackgroundShapes } from '../../../components/ui/BackgroundShapes';
import { Button } from '../../../components/ui/Button';
import { useTheme } from '../../../lib/theme';
import { useLogout } from '../../auth/hooks';
import { useUpdateDisplayName } from '../hooks';
import { displayNameSchema } from '../schema';

export function DisplayNamePage() {
  useTheme();
  const [name, setName] = useState('');
  const [validationError, setValidationError] = useState('');
  const updateMutation = useUpdateDisplayName();
  const logout = useLogout();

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
    } catch {
      // Handled via updateMutation.error
    }
  };

  const errorMessage =
    validationError ||
    (updateMutation.error instanceof Error ? updateMutation.error.message : '');

  return (
    <div className="relative w-full h-[100dvh] overflow-clip flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <BackgroundShapes />
      <main className="relative z-10 flex-1 min-w-0 min-h-0 overflow-y-auto flex px-[18px] py-6">
        <motion.form
          onSubmit={handleSubmit}
          noValidate
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="m-auto w-full max-w-[400px] bg-[var(--card)] border border-[var(--line)] rounded-[20px] px-[22px] py-7 flex flex-col gap-[14px] shadow-[0_30px_70px_rgba(14,62,49,0.16)]"
        >
          <div className="relative overflow-hidden rounded-[14px] p-[18px] bg-[linear-gradient(135deg,#0E3E31,#1F8468)] text-white mb-1">
            <div className="font-extrabold text-[20px]">Daily</div>
            <div className="text-[13px] text-[#CDE5DA] mt-1">Small wins, every single day.</div>
          </div>

          <h1 className="m-0 text-[24px] font-extrabold text-[var(--ink)]">
            What should we call you?
          </h1>

          <label className="flex flex-col gap-1.5 text-[13px] text-[var(--mut)]">
            Display name
            <input
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              className="h-12 w-full box-border border border-[var(--line)] rounded-[10px] px-3 text-[15px] text-[var(--ink)] bg-[var(--card)] focus:outline-2 focus:outline-[var(--pri)]"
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
            className="min-h-[48px] text-[15px] rounded-[10px] shadow-none bg-[var(--pri)]"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? 'Saving...' : 'Continue'}
          </Button>

          <Button type="button" variant="ghost" fullWidth onClick={logout}>
            Sign out
          </Button>
        </motion.form>
      </main>
    </div>
  );
}
