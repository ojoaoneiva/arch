/**
 * Wraps every IPC handler (SEC-13): checks the sender, validates the payload with Zod and turns
 * any unexpected exception into a generic error, so no stack trace or path reaches the renderer.
 */
import { err, type PlatformError, type Result } from "@grafita/core";
import type { z } from "zod";
import type { IpcChannel } from "../../contract/ipc-contract.ts";
import { isTrustedSender, type IpcSender } from "./trusted-sender.ts";

export type IpcReply = Result<unknown, PlatformError>;

export interface IpcRoute<S extends z.ZodType> {
  readonly channel: IpcChannel;
  readonly payload: S;
  readonly handle: (payload: z.output<S>) => Promise<IpcReply>;
}

/** The subset of Electron's ipcMain this module needs. */
export interface IpcRegistrar {
  handle(
    channel: string,
    listener: (event: IpcSender, payload: unknown) => Promise<IpcReply>,
  ): void;
}

export interface RegisterOptions {
  readonly allowedOrigins: readonly string[];
  /** Reports unexpected failures (redacted logger, M0-B9). */
  readonly onUnexpected: (channel: IpcChannel, error: unknown) => void;
}

export const route = <S extends z.ZodType>(definition: IpcRoute<S>): IpcRoute<S> => definition;

export const registerHandlers = (
  ipc: IpcRegistrar,
  routes: readonly IpcRoute<z.ZodType>[],
  options: RegisterOptions,
): void => {
  for (const { channel, payload, handle } of routes) {
    ipc.handle(channel, async (event, raw) => {
      if (!isTrustedSender(event, options.allowedOrigins)) return err({ code: "invalid-request" });
      const parsed = payload.safeParse(raw);
      if (!parsed.success) return err({ code: "invalid-request" });
      try {
        return await handle(parsed.data);
      } catch (error) {
        options.onUnexpected(channel, error);
        return err({ code: "unexpected" });
      }
    });
  }
};
