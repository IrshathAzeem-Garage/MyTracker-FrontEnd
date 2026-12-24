import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { BackgroundShapes } from '../../../components/ui/BackgroundShapes';
import { Button } from '../../../components/ui/Button';
import { useTheme } from '../../../lib/theme';
import { useCurrentUser, useLogin } from '../hooks';
import { loginSchema } from '../schema';

export function LoginPage() {
  useTheme();
  const navigate = useNavigate();
  const { data: user, isLoading } = useCurrentUser();
  const loginMutation = useLogin();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState('');

  if (!isLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError('');
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Check your email and password.');
      return;
    }

    try {
      await loginMutation.mutateAsync(parsed.data);
      navigate('/dashboard', { replace: true });
    } catch {
      // Handled via loginMutation.error
    }
  };

  const errorMessage =
    validationError ||
    (loginMutation.error instanceof Error ? loginMutation.error.message : '');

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

          <h1 className="m-0 text-[24px] font-extrabold text-[var(--ink)]">Welcome back</h1>

          <label className="flex flex-col gap-1.5 text-[13px] text-[var(--mut)]">
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 w-full box-border border border-[var(--line)] rounded-[10px] px-3 text-[15px] text-[var(--ink)] bg-[var(--card)] focus:outline-2 focus:outline-[var(--pri)]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[13px] text-[var(--mut)]">
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? 'Signing in...' : 'Sign in'}
          </Button>
        </motion.form>
      </main>
    </div>
  );
}
