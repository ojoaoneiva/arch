/**
 * Curated materials (M8): woods, wood floors, concretes, burnt cement, stones, marbles and
 * granites. Every source is CC0 (ambientCG, Poly Haven); chosen by eye from the sources'
 * previews (clean, architectural, no grime) on 2026-12-25.
 */
import { acg, material, ph } from "./material-helpers.ts";
import { STONE_MATERIALS } from "./materials-stone.ts";
import type { MaterialSource } from "./source-types.ts";

const WOOD: readonly MaterialSource[] = [
  material.wood("wood-pine", acg("Wood096"), ["Pinus natural", "Natural pine", "Pino natural"]),
  material.wood("wood-ash-light", acg("Wood095"), ["Freijó claro", "Light ash", "Fresno claro"], {
    size: 1,
  }),
  material.wood("wood-cherry", acg("Wood092"), ["Cerejeira", "Cherry", "Cerezo"]),
  material.wood("wood-espresso", acg("Wood051"), [
    "Madeira tabaco",
    "Espresso wood",
    "Madera tabaco",
  ]),
  material.wood("wood-oak", acg("Wood049"), ["Carvalho", "Oak", "Roble"]),
  material.wood("wood-walnut", acg("Wood066"), ["Nogueira", "Walnut", "Nogal"]),
  material.wood("wood-ivory", acg("Wood058"), ["Marfim fino", "Fine ivory wood", "Madera marfil"]),
  material.wood("wood-imbuia", acg("Wood067"), ["Imbuia escura", "Dark imbuia", "Imbuia oscura"]),
  material.wood("wood-veneer-light", acg("Wood048"), [
    "Lâmina natural clara",
    "Light veneer",
    "Chapa natural clara",
  ]),
  material.wood("wood-mahogany", ph("dark_wood"), ["Mogno", "Mahogany", "Caoba"]),
];

const WOOD_FLOOR: readonly MaterialSource[] = [
  material["wood-floor"]("floor-oak-planks", acg("WoodFloor051"), [
    "Assoalho de carvalho",
    "Oak plank floor",
    "Tarima de roble",
  ]),
  material["wood-floor"](
    "floor-dark-glossy",
    acg("WoodFloor064"),
    ["Assoalho escuro envernizado", "Dark glossy floor", "Tarima oscura barnizada"],
    { size: 2 },
  ),
  material["wood-floor"](
    "floor-parquet-blocks",
    acg("WoodFloor070"),
    ["Parquet de tacos", "Block parquet", "Parqué de tacos"],
    { size: 1.5 },
  ),
  material["wood-floor"]("floor-rustic-planks", acg("WoodFloor043"), [
    "Tábua rústica",
    "Rustic planks",
    "Tablas rústicas",
  ]),
  material["wood-floor"](
    "floor-beige-planks",
    acg("WoodFloor062"),
    ["Assoalho bege", "Beige plank floor", "Tarima beige"],
    { size: 2 },
  ),
  material["wood-floor"]("floor-light-planks", acg("WoodFloor040"), [
    "Assoalho claro",
    "Light plank floor",
    "Tarima clara",
  ]),
  material["wood-floor"](
    "floor-herringbone",
    ph("herringbone_parquet"),
    ["Taco espinha de peixe", "Herringbone parquet", "Parqué espiga"],
    { pattern: { kind: "herringbone", width: 90, length: 450 } },
  ),
  material["wood-floor"]("floor-parquet-rect", ph("rectangular_parquet"), [
    "Taco retangular",
    "Rectangular parquet",
    "Parqué rectangular",
  ]),
  material["wood-floor"]("floor-laminate", ph("laminate_floor_02"), [
    "Piso laminado",
    "Laminate floor",
    "Suelo laminado",
  ]),
  material["wood-floor"]("floor-hardwood", ph("wood_floor"), [
    "Piso de madeira maciça",
    "Hardwood floor",
    "Suelo de madera maciza",
  ]),
  material["wood-floor"](
    "deck-red",
    ph("wood_floor_deck"),
    ["Deck de madeira", "Wooden deck", "Deck de madera"],
    { tags: ["externo", "piscina"] },
  ),
  material["wood-floor"](
    "deck-grey",
    ph("wood_planks_grey"),
    ["Deck acinzentado", "Grey deck", "Deck gris"],
    { tags: ["externo", "demolição"] },
  ),
];

const CONCRETE: readonly MaterialSource[] = [
  material.concrete("concrete-smooth-white", acg("Concrete046"), [
    "Concreto aparente liso",
    "Smooth exposed concrete",
    "Hormigón visto liso",
  ]),
  material.concrete(
    "concrete-grey",
    acg("Concrete030"),
    ["Concreto aparente cinza", "Grey exposed concrete", "Hormigón visto gris"],
    { size: 2 },
  ),
  material.concrete(
    "concrete-aged",
    acg("Concrete036"),
    ["Concreto envelhecido", "Aged concrete", "Hormigón envejecido"],
    { size: 2 },
  ),
  material.concrete("concrete-ribbed", acg("Concrete045"), [
    "Concreto ripado",
    "Ribbed concrete",
    "Hormigón acanalado",
  ]),
  material.concrete("concrete-rough", acg("Concrete040"), [
    "Concreto rústico",
    "Rough concrete",
    "Hormigón rústico",
  ]),
  material.concrete(
    "concrete-industrial",
    acg("Concrete047A"),
    ["Piso industrial", "Industrial floor", "Suelo industrial"],
    { size: 2.5 },
  ),
  material.concrete("concrete-troweled", ph("hangar_concrete_floor"), [
    "Concreto desempenado",
    "Troweled concrete",
    "Hormigón fratasado",
  ]),
];

const BURNT_CEMENT: readonly MaterialSource[] = [
  material["burnt-cement"](
    "cement-beige",
    acg("Concrete048"),
    ["Cimento queimado bege", "Beige polished cement", "Cemento pulido beige"],
    { size: 2.5 },
  ),
  material["burnt-cement"]("cement-light", acg("Concrete034"), [
    "Cimento queimado claro",
    "Light polished cement",
    "Cemento pulido claro",
  ]),
  material["burnt-cement"](
    "cement-grey",
    acg("Concrete042A"),
    ["Cimento queimado cinza", "Grey polished cement", "Cemento pulido gris"],
    { size: 2.5 },
  ),
  material["burnt-cement"]("cement-polished", ph("smooth_concrete_floor"), [
    "Cimento polido",
    "Polished concrete",
    "Hormigón pulido",
  ]),
  material["burnt-cement"]("cement-green", ph("painted_concrete"), [
    "Cimento queimado verde",
    "Green painted cement",
    "Cemento pintado verde",
  ]),
  material["burnt-cement"]("cement-worn", ph("scuffed_cement"), [
    "Cimento queimado gasto",
    "Worn polished cement",
    "Cemento pulido gastado",
  ]),
];

export const WOOD_STONE_MATERIALS: readonly MaterialSource[] = [
  ...WOOD,
  ...WOOD_FLOOR,
  ...CONCRETE,
  ...BURNT_CEMENT,
  ...STONE_MATERIALS,
];
