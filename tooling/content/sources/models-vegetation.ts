/**
 * The vegetation library (M9, ADR-065, ADR-067): only plants the author made from scans of
 * their own (tooling/content/inputs/), built by the pipeline's generators with the card
 * method of the coconut palm. The Poly Haven plants and objects were removed (2026-12-27).
 * The method and each species' parameters are in docs/05, "Vegetação por cartões".
 */
import { authored, generated } from "./model-helpers.ts";
import type { ModelSource } from "./source-types.ts";

/** Fronds and leaflets read better at 2048; the rest keep the default 1024. */
const FINE = { textureMax: 2048 } as const;

const PALMS: readonly ModelSource[] = [
  generated.palm("coconut-palm", "coconut-palm", ["Coqueiro", "Coconut palm", "Cocotero"], {
    tags: ["palmeira", "praia"],
    ...FINE,
  }),
  generated.palm(
    "beccariophoenix",
    "beccariophoenix",
    ["Beccariophoenix", "High plateau coconut palm", "Palma Beccariophoenix"],
    { tags: ["palmeira", "jardim", "tropical"], ...FINE },
  ),
  generated.palm("areca", "areca", ["Areca-bambu", "Areca palm", "Palma areca"], {
    tags: ["palmeira", "touceira", "interior", "tropical"],
    ...FINE,
  }),
  generated.palm("licuala", "licuala", ["Licuala", "Australian fan palm", "Licuala"], {
    tags: ["palmeira", "leque", "sombra", "tropical"],
  }),
];

const TREES: readonly ModelSource[] = [
  generated.tree("ficus", "ficus", ["Fícus", "Chinese banyan", "Laurel de Indias"], {
    tags: ["árvore", "copa", "sombra"],
  }),
  generated.tree("tipuana", "tipuana", ["Tipuana", "Tipu tree", "Tipa"], {
    tags: ["árvore", "copa", "rua"],
  }),
  generated.tree("olive", "olive", ["Oliveira", "Olive tree", "Olivo"], {
    tags: ["árvore", "mediterrâneo", "seco"],
  }),
  generated.tree("oak", "oak", ["Carvalho", "English oak", "Roble"], {
    tags: ["árvore", "copa", "temperado"],
  }),
  generated.tree("pandanus", "screwpine", ["Pândano", "Screwpine", "Pandano"], {
    tags: ["árvore", "praia", "tropical"],
  }),
];

const SMALL: readonly ModelSource[] = [
  generated.shrub("cordyline", "cordyline", ["Dracena-vermelha", "Ti plant", "Cordiline"], {
    tags: ["arbusto", "folhagem", "tropical"],
  }),
  generated.shrub("boxwood", "boxwood", ["Buxinho", "Boxwood", "Boj"], {
    tags: ["arbusto", "topiaria", "cerca viva"],
  }),
  generated.plant("banana", "banana", ["Bananeira", "Banana plant", "Platanera"], {
    tags: ["planta", "folhagem", "tropical"],
  }),
  generated.plant(
    "guzmania",
    "guzmania",
    ["Bromélia guzmânia", "Guzmania bromeliad", "Bromelia guzmania"],
    { tags: ["planta", "bromélia", "flor", "sombra"] },
  ),
  generated.plant("stachys", "stachys", ["Orelha-de-cordeiro", "Lamb's ear", "Oreja de conejo"], {
    tags: ["planta", "forração", "prateada"],
  }),
];

/** Made in Blender, light enough to stand by the hundred (ADR-087). */
const AUTHORED: readonly ModelSource[] = [
  authored.palm(
    "coconut-tall",
    "coconut-tall",
    ["Coqueiro alto", "Tall coconut palm", "Cocotero alto"],
    {
      tags: ["palmeira", "praia", "tropical"],
      ...FINE,
    },
  ),
  authored.tree(
    "tropical-tree",
    "tropical-tree",
    ["Árvore tropical", "Tropical shade tree", "Árbol tropical"],
    { tags: ["árvore", "copa", "sombra", "tropical"], ...FINE },
  ),
  // Not a tree to a botanist, but it stands like one: the category gives it wind and leaf light.
  authored.tree(
    "banana-tree",
    "banana-tree",
    ["Bananeira alta", "Tall banana plant", "Platanera alta"],
    {
      tags: ["bananeira", "folhagem", "tropical"],
      ...FINE,
    },
  ),
];

export const VEGETATION_MODELS: readonly ModelSource[] = [
  ...PALMS,
  ...TREES,
  ...SMALL,
  ...AUTHORED,
];
