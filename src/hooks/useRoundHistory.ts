import { useEffect, useEffectEvent, useState } from "react";
import {
  clearRoundHistory, loadRoundHistory, refreshRoundHistory, repairRoundHistory, ROUND_HISTORY_KEY, updateRoundHistory,
} from "../services/roundHistory";
import { getBrowserStorage } from "../services/safeStorage";
import type { RoundResult } from "../types";

export function useRoundHistory() {
  const [history, setHistory] = useState(() => loadRoundHistory());
  const refresh = useEffectEvent(() => setHistory(refreshRoundHistory(history)));

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea === getBrowserStorage() && (event.key === null || event.key === ROUND_HISTORY_KEY)) {
        refresh();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return {
    ...history,
    record: (round: RoundResult) => setHistory(updateRoundHistory(history, round)),
    retry: () => setHistory(updateRoundHistory(history)),
    repair: (original: string) => setHistory(repairRoundHistory(history, original)),
    clear: () => setHistory(clearRoundHistory(history)),
  };
}
