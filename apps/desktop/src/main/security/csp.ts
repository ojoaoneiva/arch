/** Content Security Policy (SEC-12): only local code, no eval, no inline scripts, no network. */
const BASE_POLICY: Readonly<Record<string, string>> = {
  "default-src": "'self'",
  "script-src": "'self'",
  "style-src": "'self'",
  "img-src": "'self' data: blob:",
  "font-src": "'self'",
  "connect-src": "'self'",
  "worker-src": "'self' blob:",
  "object-src": "'none'",
  "base-uri": "'none'",
  "form-action": "'none'",
  "frame-ancestors": "'none'",
  "frame-src": "'none'",
};

/**
 * `devServerOrigin` is set only by `electron-vite dev`; it allows the local dev server and its
 * hot-reload socket. Packaged builds never pass it.
 */
export const contentSecurityPolicy = (devServerOrigin?: string): string => {
  const policy = { ...BASE_POLICY };
  if (devServerOrigin !== undefined) {
    const socket = devServerOrigin.replace(/^http/, "ws");
    policy["connect-src"] = `'self' ${devServerOrigin} ${socket}`;
  }
  return Object.entries(policy)
    .map(([directive, value]) => `${directive} ${value}`)
    .join("; ");
};
