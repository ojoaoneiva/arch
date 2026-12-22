/** Minimal subscribe/notify pair for useSyncExternalStore. */
export interface Notifier {
  readonly subscribe: (listener: () => void) => () => void;
  readonly notify: () => void;
}

export const createNotifier = (): Notifier => {
  const listeners = new Set<() => void>();
  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    notify: () => {
      for (const listener of listeners) listener();
    },
  };
};
