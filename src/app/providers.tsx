import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { BrowserRouter } from 'react-router-dom';
import { queryClient } from '../lib/queryClient';
import { ToastHost } from '../components/ui/Toast';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          {children}
          <ToastHost />
        </BrowserRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
}
