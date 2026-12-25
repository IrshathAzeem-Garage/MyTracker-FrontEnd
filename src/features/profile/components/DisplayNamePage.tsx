import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { BackgroundShapes } from '../../../components/ui/BackgroundShapes';
import { Button } from '../../../components/ui/Button';
import { Logo } from '../../../components/ui/Logo';
import { useLogout } from '../../auth/hooks';
import { useUpdateDisplayName } from '../hooks';
import { displayNameSchema } from '../schema';

export function DisplayNamePage() {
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
    <div className="relative w-full h-[100dvh] overflow-hidden sage-bg text-forest">
      <div className="relative h-full overflow-y-auto overflow-x-clip page-scroll-no-bar flex flex-col justify-center px-6 py-6">
        <BackgroundShapes />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="relative m-auto w-full max-w-[400px]"
        >
          <div className="text-center mb-5">
            <div className="flex justify-center">
              <Logo size={76} />
            </div>
            <h1 className="m-0 mt-2 font-serif text-[34px] leading-tight text-forest">
              What should we call you?
            </h1>
            <p className="m-0 mt-1.5 text-sm text-forest-body">
              Personalise your Locked In greeting.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-ivory/92 border border-border rounded-[28px] p-5 shadow-[0_12px_32px_rgba(52,67,51,0.08)] flex flex-col gap-3"
          >
            <label className="flex flex-col gap-1.5 font-ui text-xs font-bold text-forest">
              Display name
              <input
                type="text"
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                className="h-[50px] w-full box-border border border-border rounded-[16px] px-3.5 text-[15px] text-forest bg-white"
              />
            </label>

            {errorMessage && (
              <div role="alert" className="text-[13px] font-semibold text-miss">
                {errorMessage}
              </div>
            )}

            <Button
              type="submit"
              fullWidth
              className="min-h-[52px] text-[15px]"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? 'Saving...' : 'Continue'}
            </Button>

            <Button type="button" variant="ghost" fullWidth onClick={logout}>
              Sign out
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
