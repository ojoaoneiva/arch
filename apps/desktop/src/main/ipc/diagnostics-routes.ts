/** Renderer error reports go to the redacted local log; bounded so a loop cannot flood it. */
import { ok, type Logger } from "@grafita/core";
import { z } from "zod";
import { DIAGNOSTICS_CHANNELS } from "../../contract/ipc-contract.ts";
import { route, type IpcRoute } from "./register-handlers.ts";

const reportPayload = z.object({
  where: z.string().min(1).max(100),
  message: z.string().max(2000),
});

export const MAX_REPORTS_PER_MINUTE = 30;

export const diagnosticsRoutes = (
  logger: Logger,
  now: () => number = Date.now,
): readonly IpcRoute<z.ZodType>[] => {
  let windowStart = 0;
  let count = 0;
  return [
    route({
      channel: DIAGNOSTICS_CHANNELS.reportError,
      payload: reportPayload,
      handle: ({ where, message }) => {
        const time = now();
        if (time - windowStart > 60_000) {
          windowStart = time;
          count = 0;
        }
        count += 1;
        if (count <= MAX_REPORTS_PER_MINUTE) logger.error("renderer-error", { where, message });
        return Promise.resolve(ok(null));
      },
    }),
  ];
};
