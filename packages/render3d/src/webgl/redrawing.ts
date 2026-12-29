/** Wraps a change so that it draws the view again after it runs. */
export const redrawing =
  (draw: () => void) =>
  <A extends unknown[]>(change: (...args: A) => void) =>
  (...args: A): void => {
    change(...args);
    draw();
  };
