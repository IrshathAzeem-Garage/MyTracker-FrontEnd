import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAppDay } from '../../domain/day';
import { getCheckins, recordCheckin } from './api';

export const CHECKINS_KEY = ['checkins'] as const;

export function useCheckins() {
  return useQuery({
    queryKey: CHECKINS_KEY,
    queryFn: getCheckins,
  });
}

/** Records a daily check-in on mount and whenever the Asia/Kolkata app day changes. */
export function useAutoCheckin() {
  const qc = useQueryClient();

  useEffect(() => {
    let lastDay = '';

    const checkInIfNeeded = () => {
      const currentDay = getAppDay();
      if (currentDay === lastDay) return;
      lastDay = currentDay;
      recordCheckin()
        .then(() => {
          qc.invalidateQueries({ queryKey: CHECKINS_KEY });
        })
        .catch(() => {
          // non-fatal background check-in
        });
    };

    checkInIfNeeded();
    const timer = window.setInterval(checkInIfNeeded, 60_000);
    return () => window.clearInterval(timer);
  }, [qc]);
}
