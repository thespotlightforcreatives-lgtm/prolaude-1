import { useEffect, useState } from 'react';
import type { DailyClockState } from '../types';
import { formatLocalDate } from '../data/constants';

function computeClockState(): DailyClockState {
  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setHours(23, 59, 0, 0);
  const diffSecs = Math.floor((cutoff.getTime() - now.getTime()) / 1000);

  return {
    todayDate: formatLocalDate(now),
    secondsUntilCutoff: Math.max(0, diffSecs),
    isPastDailyCutoff: diffSecs < 0,
  };
}

export function useDailyClock(): DailyClockState {
  const [clock, setClock] = useState<DailyClockState>(() => computeClockState());

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(computeClockState());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return clock;
}
