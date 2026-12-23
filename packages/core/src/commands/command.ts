/**
 * Every model change is an invertible Command (CLAUDE.md rule 2).
 * `apply` returns the new model, what changed and the command that undoes it.
 */
import type { Model } from "../model/model.ts";
import type { DefinitionRegistry } from "../registry/registry.ts";
import type { Result } from "../result.ts";
import type { ChangeSet } from "./changes.ts";

export interface CommandContext {
  readonly registry: DefinitionRegistry;
}

export type CommandError =
  | { readonly code: "level-exists" | "level-not-found" | "level-in-use"; readonly id: string }
  | {
      readonly code: "element-exists" | "element-not-found" | "element-in-use";
      readonly id: string;
    }
  | { readonly code: "invalid-reference"; readonly id: string }
  | { readonly code: "type-not-found" | "type-in-use" | "type-kind-changed"; readonly id: string }
  | { readonly code: "layer-not-found" | "layer-in-use"; readonly id: string }
  | { readonly code: "block-not-found" | "block-in-use"; readonly id: string }
  | { readonly code: "asset-not-found"; readonly id: string }
  | { readonly code: "view-not-found" | "sheet-not-found"; readonly id: string }
  | { readonly code: "unknown-kind" | "not-movable"; readonly kind: string }
  | { readonly code: "invalid-props"; readonly kind: string; readonly issues: readonly string[] }
  | { readonly code: "invalid-input"; readonly issues: readonly string[] }
  | { readonly code: "empty-transaction" };

export interface Applied {
  readonly model: Model;
  readonly changes: ChangeSet;
  readonly inverse: Command;
}

export interface Command {
  readonly type: string;
  readonly apply: (model: Model, context: CommandContext) => Result<Applied, CommandError>;
}
