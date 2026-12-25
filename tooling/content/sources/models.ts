/** Every curated model, in the library's order. */
import { OBJECT_MODELS } from "./models-objects.ts";
import { VEGETATION_MODELS } from "./models-vegetation.ts";
import type { ModelSource } from "./source-types.ts";

export const MODELS: readonly ModelSource[] = [...VEGETATION_MODELS, ...OBJECT_MODELS];
