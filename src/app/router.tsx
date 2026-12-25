import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthGuard } from './AuthGuard';
import { AppLayout } from './AppLayout';
import { LoginPage } from '../features/auth/components/LoginPage';
import { DashboardPage } from '../features/dashboard/components/DashboardPage';
import { TodayPage } from '../features/routines/components/TodayPage';
import { GoalsPage } from '../features/goals/components/GoalsPage';
import { QuitPage } from '../features/quit/components/QuitPage';
import { HonorWallPage } from '../features/honor/components/HonorWallPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AuthGuard />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/today" element={<TodayPage />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/quit" element={<QuitPage />} />
          <Route path="/honor" element={<HonorWallPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
