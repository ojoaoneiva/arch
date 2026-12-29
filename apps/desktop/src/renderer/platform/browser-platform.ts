/**
 * PlatformServices for the browser (development and future web demo, ADR-002): keeps the
 * project in memory; nothing is written anywhere and no file is imported or exported.
 */
import {
  alwaysAllowedLicense,
  createModel,
  err,
  newProjectId,
  STANDARD_TYPES,
  ok,
  toSnapshot,
  type ModelSnapshot,
  type PlatformServices,
  type ProjectView,
} from "@grafita/core";

export const browserPlatform = (): PlatformServices => {
  let current: ProjectView | undefined;
  const keep = (snapshot: ModelSnapshot): ProjectView => {
    current = { title: current?.title ?? null, snapshot };
    return current;
  };
  return {
    license: alwaysAllowedLicense,
    history: {
      listVersions: () => Promise.resolve(ok([])),
      createVersion: () => Promise.resolve(err({ code: "no-project" })),
      restoreVersion: () => Promise.resolve(err({ code: "not-found" })),
      listRecoverable: () => Promise.resolve(ok([])),
      recover: () => Promise.resolve(err({ code: "not-found" })),
    },
    exchange: {
      importDxf: () => Promise.resolve(err({ code: "cancelled" })),
      importImage: () => Promise.resolve(err({ code: "cancelled" })),
      importSkp: () => Promise.resolve(err({ code: "cancelled" })),
      importModel: () => Promise.resolve(err({ code: "cancelled" })),
      exportSkp: () => Promise.resolve(err({ code: "cancelled" })),
      exportFile: () => Promise.resolve(err({ code: "cancelled" })),
    },
    diagnostics: {
      reportError: (where, message) => {
        console.error(`[${where}] ${message}`);
      },
    },
    project: {
      create: (name) => {
        current = {
          title: null,
          snapshot: toSnapshot(createModel({ id: newProjectId(), name }, STANDARD_TYPES)),
        };
        return Promise.resolve(ok(current));
      },
      open: () => Promise.resolve(current ? ok(current) : err({ code: "cancelled" })),
      save: (snapshot) => Promise.resolve(ok(keep(snapshot))),
      saveAs: (snapshot) => Promise.resolve(ok(keep(snapshot))),
      saveCleanCopy: () => Promise.resolve(err({ code: "cancelled" })),
      close: () => {
        current = undefined;
        return Promise.resolve(ok(null));
      },
    },
  };
};
