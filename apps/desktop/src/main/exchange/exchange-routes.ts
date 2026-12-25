/** IPC routes of the exchange service (SEC-13): every payload is validated here. */
import { skpExportSchema } from "@grafita/interop";
import { z } from "zod";
import { EXCHANGE_CHANNELS } from "../../contract/ipc-contract.ts";
import { route, type IpcRoute } from "../ipc/register-handlers.ts";
import type { ExchangeService } from "./exchange-service.ts";

/** Largest export accepted from the renderer (a DXF text or PDF bytes). */
export const EXPORT_MAX_BYTES = 256 * 1024 * 1024;

const noPayload = z.undefined();
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** A photo of the 3D view (M5B.19) is PNG bytes, nothing else. */
const isPng = (data: string | Uint8Array): boolean =>
  typeof data !== "string" && PNG_SIGNATURE.every((byte, i) => data[i] === byte);
const exportPayload = z
  .object({
    format: z.enum(["dxf", "pdf", "csv", "xlsx", "png"]),
    data: z.union([
      z.string().max(EXPORT_MAX_BYTES),
      z.instanceof(Uint8Array).refine((bytes) => bytes.byteLength <= EXPORT_MAX_BYTES),
    ]),
  })
  .refine(({ format, data }) => format !== "png" || isPng(data));

export const exchangeRoutes = (service: ExchangeService): readonly IpcRoute<z.ZodType>[] => [
  route({ channel: EXCHANGE_CHANNELS.importDxf, payload: noPayload, handle: service.importDxf }),
  route({
    channel: EXCHANGE_CHANNELS.importImage,
    payload: noPayload,
    handle: service.importImage,
  }),
  route({ channel: EXCHANGE_CHANNELS.importSkp, payload: noPayload, handle: service.importSkp }),
  route({
    channel: EXCHANGE_CHANNELS.importModel,
    payload: noPayload,
    handle: service.importModel,
  }),
  route({
    channel: EXCHANGE_CHANNELS.exportSkp,
    payload: skpExportSchema,
    handle: (model) => service.exportSkp(model),
  }),
  route({
    channel: EXCHANGE_CHANNELS.exportFile,
    payload: exportPayload,
    handle: ({ format, data }) => service.exportFile(format, data),
  }),
];
