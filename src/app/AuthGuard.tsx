import { useEffect } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { onUnauthorized } from '../lib/api';
import { useCurrentUser } from '../features/auth/hooks';
import { DisplayNamePage } from '../features/profile/components/DisplayNamePage';

export function AuthGuard() {
  const { data: user, isLoading, isError, error } = useCurrentUser();
  const qc = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    return onUnauthorized(() => {
      qc.clear();
      navigate('/login', { replace: true });
    });
  }, [qc, navigate]);

  if (isLoading) {
    return (
      <div className="w-full h-[100dvh] flex items-center justify-center bg-[#F5F3ED] text-[#656963] text-sm font-semibold">
        Loading...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="w-full h-[100dvh] flex flex-col items-center justify-center gap-3 bg-[#F5F3ED] px-6 text-center">
        <div className="text-[15px] font-bold text-[#292B29]">
          {error instanceof Error ? error.message : 'Unable to connect to the server.'}
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[44px] px-5 rounded-[10px] bg-[#176B55] text-white font-bold text-sm cursor-pointer border-0"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.display_name.trim()) {
    return <DisplayNamePage />;
  }

  return <Outlet context={{ user }} />;
}
