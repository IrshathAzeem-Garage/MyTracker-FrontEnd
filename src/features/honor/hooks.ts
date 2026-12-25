import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRankIdsToSave, type HonorMedal } from '../../domain/honor';
import { getEarnedMedals, saveEarnedMedals } from './api';

export const MEDALS_KEY = ['earned-medals'] as const;

export function useEarnedMedals() {
  return useQuery({
    queryKey: MEDALS_KEY,
    queryFn: getEarnedMedals,
  });
}

export function useSyncEarnedMedals(params: {
  medals: HonorMedal[];
  totalGoldDays: number;
  today: string;
  ready: boolean;
}) {
  const { medals, totalGoldDays, today, ready } = params;
  const qc = useQueryClient();
  const medalsQuery = useEarnedMedals();
  const [unlockQueue, setUnlockQueue] = useState<HonorMedal[]>([]);

  const hadInitialDataRef = useRef(false);
  const initialEmptySilentRef = useRef<boolean | null>(null);
  const pendingIdsRef = useRef<Set<string>>(new Set());

  const saveMutation = useMutation({
    mutationFn: saveEarnedMedals,
    onSuccess: (res, vars) => {
      for (const item of vars) pendingIdsRef.current.delete(item.medal_id);
      qc.invalidateQueries({ queryKey: MEDALS_KEY });

      if (initialEmptySilentRef.current) {
        initialEmptySilentRef.current = false;
        return;
      }

      if (res.inserted.length > 0) {
        const insertedMap = new Map(res.inserted.map((r) => [r.medal_id, r.earned_on]));
        const newlyUnlocked = medals
          .filter((m) => insertedMap.has(m.id))
          .map((m) => ({
            ...m,
            earned: true,
            earnedOn: insertedMap.get(m.id) ?? today,
          }));
        if (newlyUnlocked.length > 0) {
          setUnlockQueue((prev) => {
            const existing = new Set(prev.map((p) => p.id));
            return [...prev, ...newlyUnlocked.filter((n) => !existing.has(n.id))];
          });
        }
      }
    },
    onError: (_err, vars) => {
      for (const item of vars) pendingIdsRef.current.delete(item.medal_id);
    },
  });

  useEffect(() => {
    if (!ready || !medalsQuery.isSuccess) return;
    const saved = medalsQuery.data;

    if (!hadInitialDataRef.current) {
      hadInitialDataRef.current = true;
      initialEmptySilentRef.current = saved.length === 0;
    }

    const savedSet = new Set(saved.map((s) => s.medal_id));
    const toSaveMedals = medals.filter(
      (m) => m.liveEarned && !savedSet.has(m.id) && !pendingIdsRef.current.has(m.id),
    );
    const toSaveRanks = getRankIdsToSave(totalGoldDays, saved).filter(
      (id) => !pendingIdsRef.current.has(id),
    );

    if (toSaveMedals.length === 0 && toSaveRanks.length === 0) {
      if (initialEmptySilentRef.current) {
        initialEmptySilentRef.current = false;
      }
      return;
    }

    const payload = [
      ...toSaveMedals.map((m) => ({ medal_id: m.id, earned_on: m.earnedOn ?? today })),
      ...toSaveRanks.map((id) => ({ medal_id: id, earned_on: today })),
    ];
    for (const item of payload) pendingIdsRef.current.add(item.medal_id);
    saveMutation.mutate(payload);
  }, [ready, medalsQuery.isSuccess, medalsQuery.data, medals, totalGoldDays, today, saveMutation]);

  const dismissCurrentUnlock = () => {
    setUnlockQueue((prev) => prev.slice(1));
  };

  return {
    medalsQuery,
    currentUnlock: unlockQueue[0] ?? null,
    dismissCurrentUnlock,
  };
}
