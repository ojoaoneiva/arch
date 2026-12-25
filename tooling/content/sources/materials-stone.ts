/**
 * Curated stones, marbles and granites (M8). Every source is CC0 (ambientCG, Poly Haven);
 * chosen by eye from the sources' previews on 2026-12-25.
 */
import { acg, material, ph, tile } from "./material-helpers.ts";
import type { MaterialSource } from "./source-types.ts";

const STONE: readonly MaterialSource[] = [
  material.stone("travertine-light", acg("Travertine009"), [
    "Travertino claro",
    "Light travertine",
    "Travertino claro",
  ]),
  material.stone("travertine-roman", acg("Travertine004"), [
    "Travertino romano",
    "Roman travertine",
    "Travertino romano",
  ]),
  material.stone("travertine-beige", acg("Travertine001"), [
    "Travertino bege",
    "Beige travertine",
    "Travertino beige",
  ]),
  material.stone("onyx-white", acg("Onyx015"), ["Ônix branco", "White onyx", "Ónix blanco"], {
    size: 1.5,
  }),
  material.stone("onyx-black", acg("Onyx013"), ["Ônix negro", "Black onyx", "Ónix negro"], {
    size: 1.5,
  }),
  material.stone("slate-floor", ph("slate_floor_03"), ["Ardósia", "Slate", "Pizarra"]),
  material.stone(
    "stone-flagstone",
    ph("stone_tiles"),
    ["Pedra em cacos", "Flagstone", "Piedra irregular"],
    { tags: ["externo", "caco"] },
  ),
  material.stone("sandstone-blocks", ph("sandstone_blocks_08"), [
    "Arenito em blocos",
    "Sandstone blocks",
    "Arenisca en bloques",
  ]),
  material.stone(
    "stone-grey-smooth",
    acg("Rock020"),
    ["Pedra cinza lisa", "Smooth grey stone", "Piedra gris lisa"],
    { size: 2 },
  ),
];

const MARBLE: readonly MaterialSource[] = [
  material.marble(
    "marble-carrara",
    acg("Marble012"),
    ["Mármore branco com veios cinza", "White veined marble", "Mármol blanco veteado"],
    { size: 1.5, tags: ["carrara"] },
  ),
  material.marble(
    "marble-nero",
    acg("Marble016"),
    ["Mármore preto com veios", "Black veined marble", "Mármol negro veteado"],
    { size: 1.5, tags: ["nero marquina"] },
  ),
  material.marble(
    "marble-white",
    acg("Marble021"),
    ["Mármore branco", "White marble", "Mármol blanco"],
    { size: 1.5, tags: ["thassos", "prima"] },
  ),
  material.marble(
    "marble-crema",
    acg("Marble014"),
    ["Mármore crema", "Cream marble", "Mármol crema"],
    { size: 1.5, tags: ["crema marfil"] },
  ),
  material.marble(
    "marble-beige",
    acg("Marble020"),
    ["Mármore bege", "Beige marble", "Mármol beige"],
    { size: 1.5, tags: ["bege bahia"] },
  ),
  material.marble(
    "marble-green",
    acg("Marble009"),
    ["Mármore verde-escuro", "Dark green marble", "Mármol verde oscuro"],
    { size: 1.5, tags: ["verde guatemala"] },
  ),
  material.marble(
    "marble-blue",
    acg("Marble023"),
    ["Mármore azul-escuro", "Dark blue marble", "Mármol azul oscuro"],
    { size: 1.5 },
  ),
  material.marble(
    "marble-grey-brown",
    acg("Marble024"),
    ["Mármore cinza-amarronzado", "Grey-brown marble", "Mármol gris pardo"],
    { size: 1.5, tags: ["emperador"] },
  ),
];

const GRANITE: readonly MaterialSource[] = [
  material.granite(
    "granite-white",
    acg("Granite002A"),
    ["Granito branco", "White granite", "Granito blanco"],
    { size: 1, tags: ["bancada", "itaúnas"] },
  ),
  material.granite(
    "granite-rose",
    acg("Granite001A"),
    ["Granito rosado", "Rose granite", "Granito rosado"],
    { size: 1, tags: ["bancada"] },
  ),
  material.granite(
    "granite-grey",
    acg("Granite005A"),
    ["Granito cinza", "Grey granite", "Granito gris"],
    { size: 1, tags: ["bancada", "andorinha"] },
  ),
  material.granite(
    "granite-grey-light",
    acg("Granite003A"),
    ["Granito cinza-claro", "Light grey granite", "Granito gris claro"],
    { size: 1, tags: ["bancada", "corumbá"] },
  ),
  material.granite(
    "granite-brown",
    acg("Granite006A"),
    ["Granito marrom", "Brown granite", "Granito marrón"],
    { size: 1, tags: ["bancada", "café"] },
  ),
  material.granite(
    "granite-gold",
    acg("Granite007A"),
    ["Granito amarelo", "Gold granite", "Granito amarillo"],
    { size: 1, tags: ["bancada", "ornamental"] },
  ),
  material.granite(
    "granite-black-tiles",
    ph("granite_tile_03"),
    ["Granito preto em placas", "Black granite tiles", "Losas de granito negro"],
    { pattern: tile(600) },
  ),
];

export const STONE_MATERIALS: readonly MaterialSource[] = [...STONE, ...MARBLE, ...GRANITE];
