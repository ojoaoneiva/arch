/** Renovation phases (doc 04 principle 7). An element without a phase is new. */
export const PHASES = ["existing", "demolished", "new"] as const;
export type Phase = (typeof PHASES)[number];
