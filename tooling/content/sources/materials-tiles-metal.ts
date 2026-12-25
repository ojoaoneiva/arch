/**
 * Curated materials (M8): porcelain and ceramic tiles, metals and glass. Tile sizes in plan
 * were read off the colour maps after the first fetch (joints counted across the texture).
 * Glass needs no textures: it is physical (transmission, index of refraction, tint), except
 * the fluted glass, whose ribs the pipeline draws as a normal map.
 */
import { acg, material, ph, tile } from "./material-helpers.ts";
import type { MaterialSource } from "./source-types.ts";

const PORCELAIN: readonly MaterialSource[] = [
  material.porcelain(
    "porcelain-white-large",
    acg("Tiles141"),
    ["Porcelanato branco acetinado", "White satin porcelain tile", "Porcelánico blanco satinado"],
    { pattern: tile(500) },
  ),
  material.porcelain(
    "porcelain-limestone",
    acg("Tiles143"),
    ["Porcelanato calcário bege", "Beige limestone porcelain", "Porcelánico caliza beige"],
    { pattern: tile(500) },
  ),
  material.porcelain(
    "porcelain-cream",
    acg("Tiles139"),
    ["Porcelanato creme", "Cream porcelain tile", "Porcelánico crema"],
    { pattern: tile(500) },
  ),
  material.porcelain(
    "porcelain-white-polished",
    acg("Tiles107"),
    ["Porcelanato branco polido", "Polished white porcelain", "Porcelánico blanco pulido"],
    { pattern: tile(250) },
  ),
  material.porcelain(
    "porcelain-black-polished",
    acg("Tiles108"),
    ["Porcelanato preto polido", "Polished black porcelain", "Porcelánico negro pulido"],
    { pattern: tile(250) },
  ),
  material.porcelain(
    "porcelain-marble-dark",
    acg("Tiles075"),
    [
      "Porcelanato marmorizado escuro",
      "Dark marble-look porcelain",
      "Porcelánico marmolado oscuro",
    ],
    { pattern: tile(450) },
  ),
  material.porcelain(
    "porcelain-checker",
    acg("Tiles074"),
    [
      "Porcelanato xadrez preto e branco",
      "Black and white checker tile",
      "Ajedrezado blanco y negro",
    ],
    { pattern: tile(350) },
  ),
  material.porcelain(
    "porcelain-plain-white",
    acg("Porcelain001"),
    ["Porcelanato branco liso", "Plain white porcelain", "Porcelánico blanco liso"],
    { size: 1 },
  ),
  material.porcelain(
    "porcelain-cement-look",
    ph("concrete_tiles_02"),
    ["Porcelanato cimentício", "Cement-look porcelain", "Porcelánico efecto cemento"],
    { pattern: tile(600) },
  ),
  material.porcelain(
    "porcelain-stone-grey",
    ph("floor_tiles_02"),
    ["Porcelanato pedra cinza", "Grey stone-look porcelain", "Porcelánico piedra gris"],
    { pattern: tile(800) },
  ),
];

const CERAMIC: readonly MaterialSource[] = [
  material.ceramic(
    "ceramic-subway-white",
    acg("Tiles036"),
    ["Azulejo metrô branco", "White subway tile", "Azulejo metro blanco"],
    { size: 1, pattern: tile(100) },
  ),
  material.ceramic(
    "ceramic-subway-green",
    acg("Tiles032"),
    ["Azulejo metrô verde", "Green subway tile", "Azulejo metro verde"],
    { size: 1, pattern: tile(100) },
  ),
  material.ceramic(
    "ceramic-white-10",
    acg("Tiles133A"),
    ["Cerâmica branca 10×10", "White 10×10 tile", "Cerámica blanca 10×10"],
    { size: 1, pattern: tile(100) },
  ),
  material.ceramic("mosaic-hexagon-white", acg("Tiles071"), [
    "Pastilha hexagonal branca",
    "White hexagon mosaic",
    "Mosaico hexagonal blanco",
  ]),
  material.ceramic(
    "mosaic-penny-black",
    acg("Tiles129B"),
    ["Pastilha redonda preta", "Black penny mosaic", "Mosaico redondo negro"],
    { size: 0.5 },
  ),
  material.ceramic(
    "mosaic-pool-blue",
    acg("Tiles132A"),
    ["Pastilha azul de piscina", "Blue pool mosaic", "Gresite azul de piscina"],
    { size: 0.5, tags: ["piscina"] },
  ),
  material.ceramic(
    "azulejo-portuguese",
    acg("Tiles101"),
    ["Azulejo português azul", "Blue Portuguese azulejo", "Azulejo portugués azul"],
    { pattern: tile(150) },
  ),
  material.ceramic(
    "hydraulic-yellow",
    acg("Tiles131"),
    ["Ladrilho hidráulico amarelo", "Yellow encaustic tile", "Baldosa hidráulica amarilla"],
    { pattern: tile(200) },
  ),
  material.ceramic(
    "hydraulic-black-white",
    acg("Tiles081"),
    [
      "Ladrilho hidráulico preto e branco",
      "Black and white encaustic tile",
      "Baldosa hidráulica blanca y negra",
    ],
    { size: 1, pattern: tile(200) },
  ),
  material.ceramic(
    "terracotta-floor",
    ph("terracotta_floor_tiles"),
    ["Lajota cerâmica", "Terracotta floor tile", "Baldosa de terracota"],
    { pattern: tile(300) },
  ),
  material.ceramic(
    "ceramic-black-square",
    acg("Tiles052"),
    ["Cerâmica preta quadrada", "Black square tile", "Cerámica negra cuadrada"],
    { size: 1, pattern: tile(200) },
  ),
];

const METAL: readonly MaterialSource[] = [
  material.metal(
    "steel-polished",
    acg("Metal049A"),
    ["Aço inox polido", "Polished stainless steel", "Acero inoxidable pulido"],
    { size: 1 },
  ),
  material.metal(
    "steel-brushed",
    acg("Metal009"),
    ["Aço inox escovado", "Brushed stainless steel", "Acero inoxidable cepillado"],
    { size: 1 },
  ),
  material.metal("aluminium", acg("Metal050A"), ["Alumínio", "Aluminium", "Aluminio"], { size: 1 }),
  material.metal(
    "brass-polished",
    acg("Metal048A"),
    ["Latão polido", "Polished brass", "Latón pulido"],
    { size: 1, tags: ["dourado"] },
  ),
  material.metal("brass-matte", acg("Metal048C"), ["Latão fosco", "Matte brass", "Latón mate"], {
    size: 1,
    tags: ["dourado"],
  }),
  material.metal("copper", acg("Metal057A"), ["Cobre", "Copper", "Cobre"], { size: 1 }),
  material.metal(
    "metal-black-matte",
    acg("Metal046A"),
    ["Metal preto fosco", "Matte black metal", "Metal negro mate"],
    { size: 1 },
  ),
  material.metal("corten", acg("Rust009"), ["Aço corten", "Weathering steel", "Acero corten"], {
    size: 1.5,
  }),
  material.metal(
    "corrugated-steel",
    acg("CorrugatedSteel005"),
    ["Telha metálica ondulada", "Corrugated steel", "Chapa ondulada"],
    { size: 1.5 },
  ),
  material.metal(
    "diamond-plate",
    acg("DiamondPlate009"),
    ["Chapa xadrez", "Diamond plate", "Chapa estriada"],
    { size: 1 },
  ),
];

interface Pane {
  readonly tint: readonly [number, number, number];
  readonly roughness: number;
}

const glass = (
  id: string,
  names: readonly [string, string, string],
  { tint, roughness }: Pane,
  extra: Partial<MaterialSource> = {},
): MaterialSource =>
  material.glass(id, undefined, names, {
    size: 1,
    physical: { transmission: 0.95, ior: 1.52, thickness: 0.008, tint, roughness },
    ...extra,
  });

const GLASS: readonly MaterialSource[] = [
  glass("glass-clear", ["Vidro incolor", "Clear glass", "Vidrio incoloro"], {
    tint: [0.95, 0.98, 0.97],
    roughness: 0.02,
  }),
  glass("glass-green", ["Vidro verde", "Green glass", "Vidrio verde"], {
    tint: [0.72, 0.88, 0.78],
    roughness: 0.02,
  }),
  glass("glass-smoke", ["Vidro fumê", "Smoked glass", "Vidrio ahumado"], {
    tint: [0.45, 0.47, 0.48],
    roughness: 0.02,
  }),
  glass("glass-bronze", ["Vidro bronze", "Bronze glass", "Vidrio bronce"], {
    tint: [0.7, 0.58, 0.44],
    roughness: 0.02,
  }),
  glass("glass-frosted", ["Vidro jateado", "Frosted glass", "Vidrio esmerilado"], {
    tint: [0.95, 0.97, 0.97],
    roughness: 0.38,
  }),
  glass(
    "glass-fluted",
    ["Vidro canelado", "Fluted glass", "Vidrio acanalado"],
    { tint: [0.95, 0.98, 0.97], roughness: 0.08 },
    { generated: "flutes", size: 0.2 },
  ),
  material.glass("mirror", undefined, ["Espelho", "Mirror", "Espejo"], {
    size: 1,
    physical: {
      transmission: 0,
      ior: 1.5,
      thickness: 0,
      tint: [0.92, 0.93, 0.93],
      roughness: 0.02,
      metalness: 1,
    },
  }),
];

export const TILE_METAL_MATERIALS: readonly MaterialSource[] = [
  ...PORCELAIN,
  ...CERAMIC,
  ...METAL,
  ...GLASS,
];
