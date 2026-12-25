import type { EarnedMedalRecord } from '../../domain/honor';
import { api } from '../../lib/api';

export function getEarnedMedals(): Promise<EarnedMedalRecord[]> {
  return api<EarnedMedalRecord[]>('/medals');
}

export function saveEarnedMedals(
  medals: Array<{ medal_id: string; earned_on?: string }>,
): Promise<{ inserted: EarnedMedalRecord[] }> {
  return api<{ inserted: EarnedMedalRecord[] }>('/medals', 'POST', { medals });
}
