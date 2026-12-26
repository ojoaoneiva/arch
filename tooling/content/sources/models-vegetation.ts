/**
 * The vegetation library (M9): only plants the author makes, from leaf and bark images of
 * their own (tooling/content/inputs/), built by the pipeline's generators. The scanned and
 * procedural plants of M8 were removed on 2026-12-25 (ADR-065). The method is in docs/05, "Vegetação por cartões".
 */
import { generated } from "./model-helpers.ts";
import type { ModelSource } from "./source-types.ts";

export const VEGETATION_MODELS: readonly ModelSource[] = [
  generated.palm("coconut-palm", "coconut-palm", ["Coqueiro", "Coconut palm", "Cocotero"], {
    tags: ["palmeira", "praia"],
    textureMax: 2048,
  }),
];
