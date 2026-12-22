/** Catches what would otherwise be lost: main-process exceptions and dead renderers. */
import { errorFields, type Logger } from "@grafita/core";

export interface ProcessEvents {
  on(event: "uncaughtException" | "unhandledRejection", listener: (error: unknown) => void): void;
}

export interface GoneDetails {
  readonly reason: string;
  readonly exitCode: number;
}

export interface AppEvents {
  on(
    event: "render-process-gone" | "child-process-gone",
    listener: (event: unknown, a: unknown, b?: unknown) => void,
  ): void;
}

const detailsOf = (a: unknown, b: unknown): GoneDetails => {
  const candidate = (b ?? a) as Partial<GoneDetails> | undefined;
  return {
    reason: typeof candidate?.reason === "string" ? candidate.reason : "unknown",
    exitCode: typeof candidate?.exitCode === "number" ? candidate.exitCode : -1,
  };
};

export const installCrashHandlers = (
  logger: Logger,
  report: (error: unknown, where: string) => void,
  processEvents: ProcessEvents,
  appEvents: AppEvents,
): void => {
  for (const kind of ["uncaughtException", "unhandledRejection"] as const) {
    processEvents.on(kind, (error) => {
      logger.error(kind, errorFields(error));
      report(error, kind);
    });
  }
  for (const kind of ["render-process-gone", "child-process-gone"] as const) {
    appEvents.on(kind, (_event, a, b) => {
      const { reason, exitCode } = detailsOf(a, b);
      logger.error(kind, { reason, exitCode });
    });
  }
};
