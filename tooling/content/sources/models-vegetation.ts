/**
 * Curated vegetation models (M8). Poly Haven publishes scanned plants under CC0, many as sets
 * (several plants side by side): those are split into variants, and the app picks one per
 * placement from its seed. Poly Haven has no palms, monsteras or philodendrons; the pipeline
 * generates those (generators/), with real geometry: trunks, fronds and leaflets, cut leaves.
 */
import { generated, ph } from "./model-helpers.ts";
import type { ModelSource } from "./source-types.ts";

const TREES: readonly ModelSource[] = [
  ph.tree("jacaranda", "jacaranda_tree", ["Jacarandá-mimoso", "Jacaranda", "Jacarandá"], {
    height: 9000,
    tags: ["florida", "roxa"],
  }),
  ph.tree(
    "tropical-tree-a",
    "island_tree_01",
    ["Árvore tropical frondosa", "Leafy tropical tree", "Árbol tropical frondoso"],
    { split: true },
  ),
  ph.tree(
    "tropical-tree-b",
    "island_tree_02",
    [
      "Árvore tropical de copa aberta",
      "Open-crown tropical tree",
      "Árbol tropical de copa abierta",
    ],
    { split: true },
  ),
  ph.tree("quiver-tree", "quiver_tree_01", ["Aloe-árvore", "Quiver tree", "Aloe árbol"], {
    tags: ["suculenta", "xerófita"],
  }),
  ph.tree(
    "quiver-tree-young",
    "quiver_tree_02",
    ["Aloe-árvore jovem", "Young quiver tree", "Aloe árbol joven"],
    { tags: ["suculenta"] },
  ),
  ph.tree(
    "searsia",
    "searsia_lucida",
    ["Arvoreta de folhas lustrosas", "Glossy-leaf small tree", "Arbolito de hojas brillantes"],
    { split: true, budget: 40_000 },
  ),
  ph.tree(
    "othonna",
    "othonna_cerarioides",
    ["Suculenta arbustiva", "Succulent shrub tree", "Suculenta arbustiva"],
    { split: true, budget: 40_000 },
  ),
  ph.tree("fir-sapling", "fir_sapling", ["Abeto jovem", "Young fir", "Abeto joven"], {
    split: true,
    budget: 24_000,
    tags: ["conífera", "temperada"],
  }),
  ph.tree("pine-sapling", "pine_sapling_small", ["Pinheiro jovem", "Young pine", "Pino joven"], {
    split: true,
    budget: 24_000,
    tags: ["conífera", "temperada"],
  }),
];

const PALMS_AND_GENERATED: readonly ModelSource[] = [
  generated.palm("coconut-palm", "coconut-palm", ["Coqueiro", "Coconut palm", "Cocotero"], {
    tags: ["palmeira", "praia"],
  }),
  generated.palm("royal-palm", "royal-palm", ["Palmeira-imperial", "Royal palm", "Palma real"], {
    tags: ["palmeira"],
  }),
  generated.palm("areca-palm", "areca-palm", ["Palmeira-areca", "Areca palm", "Palmera areca"], {
    tags: ["palmeira", "touceira"],
  }),
  generated.plant("monstera", "monstera", ["Costela-de-adão", "Monstera", "Costilla de Adán"], {
    tags: ["folhagem", "interior"],
  }),
  generated.plant(
    "philodendron-heart",
    "philodendron-heart",
    ["Filodendro-cordato", "Heartleaf philodendron", "Filodendro corazón"],
    { tags: ["folhagem", "vaso"] },
  ),
  generated.plant(
    "philodendron-lobed",
    "philodendron-lobed",
    ["Imbé", "Lacy tree philodendron", "Guembé"],
    { tags: ["filodendro", "folhagem"] },
  ),
  generated.shrub("hedge", "hedge", ["Cerca viva", "Hedge", "Seto vivo"], {
    tags: ["buxinho", "muro verde"],
  }),
  generated.shrub(
    "boxwood-ball",
    "boxwood-ball",
    ["Buxinho topiado", "Boxwood ball", "Boj en bola"],
    { tags: ["topiaria"] },
  ),
];

const PLANTS: readonly ModelSource[] = [
  ph.plant(
    "pachira",
    "pachira_aquatica_01",
    ["Pachira (árvore-do-dinheiro)", "Money tree", "Pachira"],
    { split: true, mount: "floor" },
  ),
  ph.plant("potted-plant-large", "potted_plant_01", [
    "Planta em vaso grande",
    "Large potted plant",
    "Planta en maceta grande",
  ]),
  ph.plant("potted-plant-medium", "potted_plant_02", [
    "Planta em vaso médio",
    "Medium potted plant",
    "Planta en maceta mediana",
  ]),
  ph.plant(
    "potted-succulent",
    "potted_plant_04",
    ["Suculenta em vaso", "Potted succulent", "Suculenta en maceta"],
    { mount: "table" },
  ),
  ph.plant("anthurium", "anthurium_botany_01", ["Antúrio", "Anthurium", "Anturio"], {
    split: true,
  }),
  ph.plant("calathea", "calathea_orbifolia_01", ["Calathea", "Calathea", "Calathea"], {
    split: true,
  }),
  ph.plant("fern", "fern_02", ["Samambaia", "Fern", "Helecho"], { split: true }),
];

const SHRUBS_FLOWERS_GRASS: readonly ModelSource[] = [
  ph.shrub("shrub-dense", "shrub_02", ["Arbusto denso", "Dense shrub", "Arbusto denso"], {
    split: true,
  }),
  ph.shrub(
    "shrub-small",
    "shrub_04",
    ["Arbusto ornamental pequeno", "Small ornamental shrub", "Arbusto ornamental pequeño"],
    { split: true },
  ),
  ph.shrub(
    "rooibos-bush",
    "wild_rooibos_bush",
    ["Arbusto silvestre", "Wild bush", "Arbusto silvestre"],
    { split: true },
  ),
  ph.flower("sorrel", "shrub_sorrel_01", ["Trevo-azedinha", "Wood sorrel", "Acedera"], {
    split: true,
  }),
  ph.flower("gazania", "flower_gazania", ["Gazânia", "Gazania", "Gazania"], { split: true }),
  ph.flower(
    "ursinia",
    "flower_ursinia",
    ["Margarida-amarela", "Yellow daisy", "Margarita amarilla"],
    { split: true },
  ),
  ph.flower(
    "empodium",
    "flower_empodium",
    ["Florzinha amarela", "Small yellow flower", "Florecilla amarilla"],
    { split: true },
  ),
  ph.flower("periwinkle", "periwinkle_plant", ["Vinca", "Periwinkle", "Vinca"], { split: true }),
  ph.flower(
    "heliophila",
    "flower_heliophila",
    ["Heliófila azul", "Blue heliophila", "Heliófila azul"],
    { split: true },
  ),
  ph.flower("dandelion", "dandelion_01", ["Dente-de-leão", "Dandelion", "Diente de león"], {
    split: true,
  }),
  ph.grass(
    "grass-bermuda",
    "grass_bermuda_01",
    ["Touceira de grama-bermuda", "Bermuda grass clump", "Mata de grama bermuda"],
    { split: true },
  ),
  ph.grass("grass-medium", "grass_medium_01", ["Capim médio", "Medium grass", "Hierba mediana"], {
    split: true,
  }),
  ph.grass("grass-tall", "grass_medium_02", ["Capim alto", "Tall grass", "Hierba alta"], {
    split: true,
  }),
  ph.grass(
    "iceplant",
    "crystalline_iceplant",
    ["Erva-gelada (forração)", "Ice plant ground cover", "Escarchada"],
    { split: true },
  ),
  ph.grass(
    "succulent-ground",
    "cheiridopsis_succulent",
    ["Suculenta rasteira", "Ground succulent", "Suculenta rastrera"],
    { split: true },
  ),
];

export const VEGETATION_MODELS: readonly ModelSource[] = [
  ...TREES,
  ...PALMS_AND_GENERATED,
  ...PLANTS,
  ...SHRUBS_FLOWERS_GRASS,
];
