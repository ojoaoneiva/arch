/** IPC routes of the project service. Snapshots are validated again inside the service. */
import { z } from "zod";
import { IPC_CHANNELS } from "../../contract/ipc-contract.ts";
import type { ProjectService } from "../project/project-service.ts";
import { route, type IpcRoute } from "./register-handlers.ts";

const noPayload = z.undefined();
const snapshotPayload = z.unknown();
const namePayload = z.string().trim().min(1).max(200);

export const projectRoutes = (service: ProjectService): readonly IpcRoute<z.ZodType>[] => [
  route({ channel: IPC_CHANNELS.create, payload: namePayload, handle: service.create }),
  route({ channel: IPC_CHANNELS.open, payload: noPayload, handle: service.open }),
  route({ channel: IPC_CHANNELS.save, payload: snapshotPayload, handle: service.save }),
  route({ channel: IPC_CHANNELS.saveAs, payload: snapshotPayload, handle: service.saveAs }),
  route({
    channel: IPC_CHANNELS.saveCleanCopy,
    payload: snapshotPayload,
    handle: service.saveCleanCopy,
  }),
  route({ channel: IPC_CHANNELS.close, payload: noPayload, handle: service.close }),
];
