/** Composition root of the main process: wires security, IPC and the project service. */
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { app, ipcMain, protocol, session, type BrowserWindow } from "electron";
import { projectRoutes } from "./ipc/project-routes.ts";
import { registerHandlers } from "./ipc/register-handlers.ts";
import { electronDialogs } from "./project/electron-dialogs.ts";
import { createProjectService } from "./project/project-service.ts";
import { APP_ENTRY, APP_ORIGIN, APP_SCHEME } from "./security/app-protocol.ts";
import { contentSecurityPolicy } from "./security/csp.ts";
import { hardenContents } from "./security/navigation.ts";
import { denyAllPermissions } from "./security/permissions.ts";
import { attachCspHeader, serveRenderer } from "./security/serve-renderer.ts";
import { createMainWindow } from "./window.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const devServerUrl = app.isPackaged ? undefined : process.env["ELECTRON_RENDERER_URL"];
const devOrigin = devServerUrl === undefined ? undefined : new URL(devServerUrl).origin;
const csp = contentSecurityPolicy(devOrigin);

app.enableSandbox();
protocol.registerSchemesAsPrivileged([
  { scheme: APP_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
app.on("web-contents-created", (_event, contents) => {
  hardenContents(contents);
});

const start = (): void => {
  denyAllPermissions(session.defaultSession);
  serveRenderer(protocol, join(here, "../renderer"), csp);
  if (devOrigin !== undefined) attachCspHeader(session.defaultSession, csp);

  // Dialogs are parented to the window, which is created after IPC is ready.
  const windowRef: { current?: BrowserWindow } = {};
  const workDir = join(app.getPath("userData"), "work");
  const service = createProjectService(
    workDir,
    electronDialogs(() => windowRef.current),
  );
  registerHandlers(ipcMain, projectRoutes(service), {
    allowedOrigins: devOrigin === undefined ? [APP_ORIGIN] : [APP_ORIGIN, devOrigin],
    // Replaced by the redacted logger in M0-B9: only the channel name, never the error content.
    onUnexpected: (channel) => {
      console.error(`ipc handler failed: ${channel}`);
    },
  });
  windowRef.current = createMainWindow(
    join(here, "../preload/index.cjs"),
    devServerUrl ?? APP_ENTRY,
  );
};

app.on("window-all-closed", () => {
  app.quit();
});
void app.whenReady().then(start);
