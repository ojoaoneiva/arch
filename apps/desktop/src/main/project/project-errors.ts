/** Store errors become the small, path-free set the renderer understands (SEC-18, SEC-25). */
import type { PlatformError, PlatformErrorCode } from "@grafita/core";
import type { StoreError } from "@grafita/store";

const PASSTHROUGH: ReadonlySet<PlatformErrorCode> = new Set([
  "file-too-large",
  "corrupt-file",
  "file-too-new",
  "not-a-project",
  "not-found",
]);

export const toPlatformError = (error: StoreError): PlatformError => ({
  code: PASSTHROUGH.has(error.code as PlatformErrorCode)
    ? (error.code as PlatformErrorCode)
    : "corrupt-file",
});
