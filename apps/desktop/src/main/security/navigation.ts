/** Navigation, new windows and webviews are denied (SEC-14). The app is a single page. */

/** The subset of Electron's WebContents this module needs (keeps it testable without Electron). */
export interface HardenableContents {
  on(
    event: "will-navigate" | "will-redirect" | "will-attach-webview",
    listener: (event: Preventable) => void,
  ): void;
  setWindowOpenHandler(handler: () => { action: "deny" }): void;
}

export interface Preventable {
  preventDefault(): void;
}

const prevent = (event: Preventable): void => {
  event.preventDefault();
};

export const hardenContents = (contents: HardenableContents): void => {
  contents.on("will-navigate", prevent);
  contents.on("will-redirect", prevent);
  contents.on("will-attach-webview", prevent);
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
};
