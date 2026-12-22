import { describe, expect, it } from "vitest";
import { createDefinitionRegistry } from "./registry.ts";
import { testBoxDefinition } from "../testing/support.ts";

describe("definition registry", () => {
  it("validates props through the registered definition", () => {
    const created = createDefinitionRegistry([testBoxDefinition]);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const registry = created.value;
    expect(registry.has("test.box")).toBe(true);
    expect(registry.has("wall")).toBe(false);
    const valid = registry.validate("test.box", { width: 1, depth: 2 });
    expect(valid.ok && valid.value).toEqual({ width: 1, depth: 2, label: "" });
    const invalid = registry.validate("test.box", { width: 0 });
    expect(!invalid.ok && invalid.error.code).toBe("invalid-props");
    const unknown = registry.validate("wall", {});
    expect(!unknown.ok && unknown.error.code).toBe("unknown-kind");
  });

  it("refuses two definitions with the same kind", () => {
    const created = createDefinitionRegistry([testBoxDefinition, testBoxDefinition]);
    expect(!created.ok && created.error.code).toBe("duplicate-kind");
  });
});
