/** Branded identifiers: a LevelId never type-checks as an ElementId (doc 09 §2). */
declare const brand: unique symbol;
export type Brand<T, B extends string> = T & { readonly [brand]: B };

export type ProjectId = Brand<string, "ProjectId">;
export type LevelId = Brand<string, "LevelId">;
export type ElementId = Brand<string, "ElementId">;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Stable, never reused identifiers (doc 04). Uses the Web Crypto API, available in Node and browsers. */
export const newUuid = (): string => globalThis.crypto.randomUUID();
export const isUuid = (value: string): boolean => UUID.test(value);

export const newProjectId = (): ProjectId => newUuid() as ProjectId;
export const newLevelId = (): LevelId => newUuid() as LevelId;
export const newElementId = (): ElementId => newUuid() as ElementId;
