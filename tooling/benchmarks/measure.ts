/** Median wall time of a few runs, after one warm-up run (JIT). */
export const medianMs = (run: () => void, runs = 5): number => {
  run();
  const times: number[] = [];
  for (let i = 0; i < runs; i += 1) {
    const start = performance.now();
    run();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)] ?? Number.NaN;
};

/**
 * Budgets are for the reference machine (doc 05). Shared CI runners are slower and noisy, so
 * CI multiplies them; a real regression is still an order of magnitude and gets caught.
 */
export const budget = (ms: number): number => (process.env["CI"] ? ms * 3 : ms);
