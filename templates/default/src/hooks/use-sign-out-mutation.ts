import { useCallback, useState } from "react";
import type { FunctionReference } from "convex/server";
import { useMutation } from "convex/react";

import { announce } from "@/lib/a11y";
import { endSession } from "@/lib/auth-client";
import { formatError } from "@/lib/convex-error";
import { fail } from "@/lib/form-result";

type Gate = () => Promise<{ ok: true } | { ok: false; error?: string }>;

const noop = () => {};

export function useSignOutMutation(
  mutation: FunctionReference<"mutation">,
  {
    gate,
    pendingAnnouncement,
    onSuccess = noop,
  }: { gate?: Gate; pendingAnnouncement?: string; onSuccess?: () => void } = {},
): [() => Promise<void>, string | null, boolean] {
  const run = useMutation(mutation);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const submit = useCallback(async () => {
    const raise = (message: string) => setError(fail(message).error);
    setError(null);
    if (gate) {
      const passed = await gate();
      if (!passed.ok) {
        if (passed.error) raise(passed.error);
        return;
      }
    }
    setIsPending(true);
    if (pendingAnnouncement) announce(pendingAnnouncement);
    try {
      await run();
    } catch (err) {
      raise(formatError(err));
      setIsPending(false);
      return;
    }
    onSuccess();
    await endSession();
    setIsPending(false);
  }, [run, gate, pendingAnnouncement, onSuccess]);

  return [submit, error, isPending];
}
