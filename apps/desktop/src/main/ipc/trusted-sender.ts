/** Only the app's own top-level page may call IPC (SEC-13): no iframes, no other origins. */

export interface SenderFrame {
  readonly url: string;
}

export interface IpcSender {
  readonly senderFrame: SenderFrame | null;
  readonly sender: { readonly mainFrame: SenderFrame };
}

export const isTrustedSender = (event: IpcSender, allowedOrigins: readonly string[]): boolean => {
  const frame = event.senderFrame;
  if (frame === null || frame !== event.sender.mainFrame) return false;
  let origin: string;
  try {
    const url = new URL(frame.url);
    // URL.origin is "null" for custom schemes such as app://, so build it explicitly.
    origin = `${url.protocol}//${url.host}`;
  } catch {
    return false;
  }
  return allowedOrigins.includes(origin);
};
