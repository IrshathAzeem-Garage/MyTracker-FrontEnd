import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { BackgroundShapes } from '../../../components/ui/BackgroundShapes';
import { Button } from '../../../components/ui/Button';
import { Logo } from '../../../components/ui/Logo';
import { useCurrentUser, useLogin } from '../hooks';
import { loginSchema } from '../schema';

export function LoginPage() {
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
              <Logo kind="full" size={112} />
            </div>
            <h1 className="m-0 mt-2.5 font-ui font-extrabold tracking-[0.16em] uppercase text-[24px] leading-tight text-forest">
              LOCKED IN
            </h1>
            <p className="m-0 mt-1 text-sm font-semibold text-forest-body">
              Discipline Over Motivation.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-ivory/92 border border-border rounded-[28px] p-5 shadow-[0_12px_32px_rgba(52,67,51,0.08)] flex flex-col gap-2"
          >
            <label htmlFor="login-email" className="font-ui text-xs font-bold text-forest">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-[50px] w-full box-border border border-border rounded-[16px] px-3.5 text-[15px] text-forest bg-white"
            />

            <label htmlFor="login-password" className="font-ui text-xs font-bold text-forest mt-1">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-[50px] w-full box-border border border-border rounded-[16px] px-3.5 text-[15px] text-forest bg-white"
            />

            {errorMessage && (
              <div role="alert" className="text-[13px] font-semibold text-miss mt-1">
                {errorMessage}
              </div>
            )}

            <Button
              type="submit"
              fullWidth
              className="min-h-[52px] mt-2 text-[15px]"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? 'Opening...' : 'Open my journal'}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
