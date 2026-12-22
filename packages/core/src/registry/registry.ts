/**
 * Element definition registry (CLAUDE.md rule 4): each element kind registers itself;
 * the core never switches on kind. Created per app at the composition root, never global.
 */
import type { z } from "zod";
import { err, ok, type Result } from "../result.ts";
import type { Affine2 } from "../transform2.ts";

type Props = Readonly<Record<string, unknown>>;

export interface ElementDefinition {
  readonly kind: string;
  /** Validates and normalises the element's parameters. */
  readonly schema: z.ZodType<Props>;
  /**
   * Maps the element through a plan transform (move, rotate, mirror, uniform scale).
   * Kinds without it cannot be moved or copied with a transform.
   */
  readonly transform?: (props: Props, m: Affine2) => Props;
}

export type DefinitionError =
  | { readonly code: "unknown-kind"; readonly kind: string }
  | { readonly code: "invalid-props"; readonly kind: string; readonly issues: readonly string[] }
  | { readonly code: "not-movable"; readonly kind: string };

export interface DefinitionRegistry {
  readonly has: (kind: string) => boolean;
  readonly validate: (kind: string, props: unknown) => Result<Props, DefinitionError>;
  readonly transform: (kind: string, props: Props, m: Affine2) => Result<Props, DefinitionError>;
}

export const createDefinitionRegistry = (
  definitions: readonly ElementDefinition[],
): Result<DefinitionRegistry, { readonly code: "duplicate-kind"; readonly kind: string }> => {
  const byKind = new Map<string, ElementDefinition>();
  for (const definition of definitions) {
    if (byKind.has(definition.kind)) return err({ code: "duplicate-kind", kind: definition.kind });
    byKind.set(definition.kind, definition);
  }
  return ok({
    has: (kind) => byKind.has(kind),
    validate: (kind, props) => {
      const definition = byKind.get(kind);
      if (definition === undefined) return err({ code: "unknown-kind", kind });
      const parsed = definition.schema.safeParse(props);
      if (!parsed.success) {
        return err({
          code: "invalid-props",
          kind,
          issues: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
        });
      }
      return ok(parsed.data);
    },
    transform: (kind, props, m) => {
      const definition = byKind.get(kind);
      if (definition === undefined) return err({ code: "unknown-kind", kind });
      if (definition.transform === undefined) return err({ code: "not-movable", kind });
      return ok(definition.transform(props, m));
    },
  });
};
