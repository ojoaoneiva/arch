/** Composition root of the main process: wires security, IPC and the project service. */
import { readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createLogger, errorFields } from "@grafita/core";
import { findRecoverable } from "@grafita/store";
import { app, ipcMain, protocol, session, type BrowserWindow } from "electron";
import { installCrashHandlers } from "./diagnostics/crash-handlers.ts";
import { writeErrorReport } from "./diagnostics/error-report.ts";
import { fileSink } from "./diagnostics/file-sink.ts";
import { exchangeDialogs } from "./exchange/exchange-dialogs.ts";
import { exchangeRoutes } from "./exchange/exchange-routes.ts";
import { createExchangeService, type ExchangeIo } from "./exchange/exchange-service.ts";
import { runWorker } from "./exchange/run-worker.ts";
import createDxfWorker from "./exchange/dxf-worker.ts?nodeWorker";
import createSkpWorker from "./exchange/skp-worker.ts?nodeWorker";
import createGlbWorker from "./exchange/glb-worker.ts?nodeWorker";
import { diagnosticsRoutes } from "./ipc/diagnostics-routes.ts";
import { projectRoutes } from "./ipc/project-routes.ts";
import { registerHandlers } from "./ipc/register-handlers.ts";
import { electronDialogs } from "./project/electron-dialogs.ts";
import { historyRoutes } from "./project/history-routes.ts";
import { createHistoryService } from "./project/history-service.ts";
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

const logsDir = join(app.getPath("userData"), "logs");
const logger = createLogger(fileSink(logsDir));
installCrashHandlers(
  logger,
  (error, where) => {
    writeErrorReport(logsDir, error, {
      appVersion: app.getVersion(),
      platform: process.platform,
      where,
    });
  },
  process,
  app,
);

app.enableSandbox();
protocol.registerSchemesAsPrivileged([
  { scheme: APP_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
app.on("web-contents-created", (_event, contents) => {
  hardenContents(contents);
});

const exchangeIo: ExchangeIo = {
  sizeOf: async (path) => (await stat(path)).size,
  read: (path) => readFile(path),
  write: (path, data) => writeFile(path, data),
  parseDxf: (bytes) => runWorker(createDxfWorker, bytes),
  runSkp: (job) => runWorker(createSkpWorker, job),
  readGlb: (bytes) => runWorker(createGlbWorker, bytes),
};

const start = (): void => {
  denyAllPermissions(session.defaultSession);
  serveRenderer(protocol, join(here, "../renderer"), csp);
  if (devOrigin !== undefined) attachCspHeader(session.defaultSession, csp);

  // Dialogs are parented to the window, which is created after IPC is ready.
  const windowRef: { current?: BrowserWindow } = {};
  const workDir = join(app.getPath("userData"), "work");
  // Before this session creates its own working copy: what is there now was left by a crash.
  const recoverable = findRecoverable(workDir);
  const service = createProjectService(
    workDir,
    electronDialogs(() => windowRef.current),
  );
  const exchange = createExchangeService(
    exchangeDialogs(() => windowRef.current),
    exchangeIo,
  );
  const routes = [
    ...projectRoutes(service),
    ...exchangeRoutes(exchange),
    ...historyRoutes(createHistoryService(service, recoverable)),
    ...diagnosticsRoutes(logger),
  ];
  registerHandlers(ipcMain, routes, {
    allowedOrigins: devOrigin === undefined ? [APP_ORIGIN] : [APP_ORIGIN, devOrigin],
    onUnexpected: (channel, error) => {
      logger.error("ipc-handler-failed", { channel, ...errorFields(error) });
    },
  });
  logger.info("app-started", { version: app.getVersion(), platform: process.platform });
  windowRef.current = createMainWindow(
    join(here, "../preload/index.cjs"),
    devServerUrl ?? APP_ENTRY,
  );
};

app.on("window-all-closed", () => {
  app.quit();
});
void app.whenReady().then(start);
