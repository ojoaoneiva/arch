/** A set of on/off interface toggles (Snap, Orto). Interface state only. */
import { useCallback, useState } from "react";

export interface Toggles {
  readonly on: ReadonlySet<string>;
  readonly flip: (id: string) => void;
}

export const useToggles = (initial: readonly string[]): Toggles => {
  const [on, setOn] = useState<ReadonlySet<string>>(() => new Set(initial));
  const flip = useCallback((id: string) => {
    setOn((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  return { on, flip };
};
