import { useEffect, useState } from '@lynx-js/react';

/**
 * Isolated 1-second clock hook so only clock-bearing components re-render
 * every second instead of triggering full-app tree re-renders.
 */
export function useLiveClock(externalNow?: Date): Date {
  const [tick, setTick] = useState<Date>(() => externalNow ?? new Date());

  useEffect(() => {
    if (externalNow) {
      return;
    }
    const timer = setInterval(() => {
      setTick(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [externalNow]);

  return externalNow ?? tick;
}
