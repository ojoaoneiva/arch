/** IPC routes of the history service (SEC-13): ids and names are validated here. */
import { z } from "zod";
import { HISTORY_CHANNELS } from "../../contract/ipc-contract.ts";
import { route, type IpcRoute } from "../ipc/register-handlers.ts";
import type { HistoryService } from "./history-service.ts";

const noPayload = z.undefined();
const id = z.uuid();
const createPayload = z.object({ name: z.string().trim().min(1).max(200), snapshot: z.unknown() });

export const historyRoutes = (service: HistoryService): readonly IpcRoute<z.ZodType>[] => [
  route({
    channel: HISTORY_CHANNELS.listVersions,
    payload: noPayload,
    handle: service.listVersions,
  }),
  route({
    channel: HISTORY_CHANNELS.createVersion,
    payload: createPayload,
    handle: ({ name, snapshot }) => service.createVersion(name, snapshot),
  }),
  route({ channel: HISTORY_CHANNELS.restoreVersion, payload: id, handle: service.restoreVersion }),
  route({
    channel: HISTORY_CHANNELS.listRecoverable,
    payload: noPayload,
    handle: service.listRecoverable,
  }),
  route({ channel: HISTORY_CHANNELS.recover, payload: id, handle: service.recover }),
];
