/**
 * Element definition registry (CLAUDE.md rule 4): each element kind registers itself;
 * the core never switches on kind. Created per app at the composition root, never global.
 */
import type { z } from "zod";
import type { ElementId, TypeId } from "../ids.ts";
import { err, ok, type Result } from "../result.ts";
import type { Affine2 } from "../transform2.ts";

type Props = Readonly<Record<string, unknown>>;

/** An element another one depends on: the wall that hosts a door (doc 04 principle 5). */
export interface ElementReference {
  readonly id: ElementId;
  /** Kinds the referenced element may have. */
  readonly kinds: readonly string[];
}

/** What an element points to; the core checks these exist and refuses to orphan them. */
export interface References {
  readonly elements: readonly ElementReference[];
  readonly types: readonly TypeId[];
}

export const NO_REFERENCES: References = { elements: [], types: [] };

export interface ElementDefinition {
  readonly kind: string;
  /** Validates and normalises the element's parameters. */
  readonly schema: z.ZodType<Props>;
  /** Validates the parameters of the types of this kind; kinds without it have no types. */
  readonly typeSchema?: z.ZodType<Props>;
  /**
   * Maps the element through a plan transform (move, rotate, mirror, uniform scale).
   * Kinds without it cannot be moved or copied with a transform.
   */
  readonly transform?: (props: Props, m: Affine2) => Props;
  /** The elements and types the element depends on, read from validated props. */
  readonly references?: (props: Props) => References;
  /** The prop that says how high the element stands above its level; none cannot be raised. */
  readonly heightProp?: string;
}

export type DefinitionError =
  | { readonly code: "unknown-kind"; readonly kind: string }
  | { readonly code: "invalid-props"; readonly kind: string; readonly issues: readonly string[] }
  | { readonly code: "not-movable"; readonly kind: string };

export interface DefinitionRegistry {
  readonly has: (kind: string) => boolean;
  readonly validate: (kind: string, props: unknown) => Result<Props, DefinitionError>;
  readonly validateType: (kind: string, props: unknown) => Result<Props, DefinitionError>;
  readonly transform: (kind: string, props: Props, m: Affine2) => Result<Props, DefinitionError>;
  /** References of validated props; none for unknown kinds. */
  readonly references: (kind: string, props: Props) => References;
  /** Which prop raises an element of the kind (M10.8), if any does. */
  readonly heightProp: (kind: string) => string | undefined;
}

const parseWith = (
  schema: z.ZodType<Props>,
  kind: string,
  props: unknown,
): Result<Props, DefinitionError> => {
  const parsed = schema.safeParse(props);
  if (parsed.success) return ok(parsed.data);
  return err({
    code: "invalid-props",
    kind,
    issues: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
  });
};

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
      return parseWith(definition.schema, kind, props);
    },
    validateType: (kind, props) => {
      const schema = byKind.get(kind)?.typeSchema;
      if (schema === undefined) return err({ code: "unknown-kind", kind });
      return parseWith(schema, kind, props);
    },
    transform: (kind, props, m) => {
      const definition = byKind.get(kind);
      if (definition === undefined) return err({ code: "unknown-kind", kind });
      if (definition.transform === undefined) return err({ code: "not-movable", kind });
      return ok(definition.transform(props, m));
    },
    heightProp: (kind) => byKind.get(kind)?.heightProp,
    references: (kind, props) => byKind.get(kind)?.references?.(props) ?? NO_REFERENCES,
  });
};
