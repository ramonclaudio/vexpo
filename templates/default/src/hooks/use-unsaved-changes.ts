import { useState } from "react";
import { usePreventRemove } from "expo-router";

import { haptics } from "@/lib/haptics";

export function useUnsavedChanges(active: boolean) {
  const [pendingNavAction, setPendingNavAction] = useState<(() => void) | null>(null);
  const [discarded, setDiscarded] = useState(false);
  const [dismissals, setDismissals] = useState(0);

  usePreventRemove(active && !discarded, ({ repeat }) => setPendingNavAction(() => repeat));

  const discard = () => {
    haptics.warning();
    const repeat = pendingNavAction;
    setPendingNavAction(null);
    setDiscarded(true);
    repeat?.();
  };
  const dismiss = () => {
    setPendingNavAction(null);
    setDismissals((count) => count + 1);
  };

  return { pendingNavAction, discard, dismiss, dismissals };
}
