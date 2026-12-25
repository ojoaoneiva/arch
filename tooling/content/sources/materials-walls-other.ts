/**
 * Curated materials (M8): wall paints and plasters, fabrics and leathers, and the other
 * finishes (bricks, roof tiles, lawns, gravel, paving, wicker, bamboo, cork, terrazzo). The
 * paint colours share one smooth paint texture under their own tint (no extra files).
 */
import { acg, material, ph } from "./material-helpers.ts";
import type { MaterialSource } from "./source-types.ts";

const PAINT: readonly MaterialSource[] = [
  material.paint(
    "paint-smooth-white",
    ph("white_stucco"),
    ["Pintura lisa branca", "Smooth white paint", "Pintura lisa blanca"],
    { tags: ["massa corrida", "acrílica"] },
  ),
  material.paint(
    "paint-textured",
    acg("PaintedPlaster017"),
    ["Textura acrílica", "Textured paint", "Pintura texturizada"],
    { size: 1.5, tags: ["grafiato"] },
  ),
  material.paint(
    "plaster-stucco",
    acg("Plaster001"),
    ["Reboco raspado", "Scraped stucco", "Revoco raspado"],
    { size: 1.5 },
  ),
  material.paint(
    "plaster-white-rough",
    acg("Plaster002"),
    ["Reboco branco rústico", "Rough white plaster", "Revoco blanco rústico"],
    { size: 1.5 },
  ),
  material.paint(
    "plaster-grey",
    acg("Plaster004"),
    ["Reboco cinza", "Grey plaster", "Revoco gris"],
    { size: 1.5 },
  ),
  material.paint("paint-beige", ph("beige_wall_001"), [
    "Pintura acrílica bege",
    "Beige acrylic paint",
    "Pintura acrílica beige",
  ]),
  material.paint("plaster-cement", ph("plastered_wall_04"), [
    "Reboco de cimento",
    "Cement plaster",
    "Revoco de cemento",
  ]),
  material.paint(
    "wallpaper-woodchip",
    acg("Wallpaper001A"),
    ["Papel de parede texturizado", "Woodchip wallpaper", "Papel pintado texturizado"],
    { size: 1 },
  ),
];

const color = (
  id: string,
  names: readonly [string, string, string],
  tint: readonly [number, number, number],
): MaterialSource => material.paint(id, undefined, names, { shares: "paint-smooth-white", tint });

const PAINT_COLOURS: readonly MaterialSource[] = [
  color(
    "paint-off-white",
    ["Pintura branco gelo", "Off-white paint", "Pintura blanco hielo"],
    [0.94, 0.93, 0.89],
  ),
  color(
    "paint-light-grey",
    ["Pintura cinza claro", "Light grey paint", "Pintura gris claro"],
    [0.78, 0.79, 0.79],
  ),
  color(
    "paint-graphite",
    ["Pintura grafite", "Graphite paint", "Pintura grafito"],
    [0.3, 0.31, 0.33],
  ),
  color(
    "paint-sage",
    ["Pintura verde sálvia", "Sage green paint", "Pintura verde salvia"],
    [0.62, 0.68, 0.58],
  ),
  color(
    "paint-terracotta",
    ["Pintura terracota", "Terracotta paint", "Pintura terracota"],
    [0.72, 0.42, 0.3],
  ),
  color(
    "paint-petrol-blue",
    ["Pintura azul petróleo", "Petrol blue paint", "Pintura azul petróleo"],
    [0.18, 0.33, 0.38],
  ),
];

const FABRIC: readonly MaterialSource[] = [
  material.fabric(
    "fabric-plain-white",
    acg("Fabric082A"),
    ["Tecido liso branco", "Plain white fabric", "Tela lisa blanca"],
    { size: 0.4 },
  ),
  material.fabric(
    "fabric-linen-grey",
    acg("Fabric036"),
    ["Linho cinza", "Grey linen", "Lino gris"],
    { size: 0.4 },
  ),
  material.fabric(
    "fabric-wool-white",
    acg("Fabric019"),
    ["Lã branca", "White wool", "Lana blanca"],
    { size: 0.4 },
  ),
  material.fabric("fabric-knit-grey", acg("Fabric061"), ["Tricô cinza", "Grey knit", "Punto gris"]),
  material.fabric("fabric-velvet-red", ph("velour_velvet"), [
    "Veludo vinho",
    "Wine velvet",
    "Terciopelo vino",
  ]),
  material.fabric("fabric-linen-blue", ph("rough_linen"), [
    "Linho azul",
    "Blue linen",
    "Lino azul",
  ]),
  material.fabric("fabric-corduroy", ph("ribbed_corduroy"), ["Veludo cotelê", "Corduroy", "Pana"]),
  material.fabric("fabric-denim", ph("denim_fabric_03"), ["Jeans", "Denim", "Tela vaquera"]),
  material.fabric("fabric-herringbone-wool", ph("poly_wool_herringbone"), [
    "Lã espinha de peixe",
    "Herringbone wool",
    "Lana espiga",
  ]),
  material.fabric("leather-caramel", ph("fabric_leather_02"), [
    "Couro caramelo",
    "Caramel leather",
    "Cuero caramelo",
  ]),
  material.fabric("leather-brown", ph("brown_leather"), [
    "Couro marrom",
    "Brown leather",
    "Cuero marrón",
  ]),
  material.fabric(
    "leather-black",
    acg("Leather026"),
    ["Couro preto", "Black leather", "Cuero negro"],
    { size: 0.5 },
  ),
  material.fabric("carpet-beige", acg("Carpet016"), [
    "Carpete bege",
    "Beige carpet",
    "Moqueta beige",
  ]),
  material.fabric("rug-grey", acg("Carpet001"), ["Tapete cinza", "Grey rug", "Alfombra gris"], {
    size: 1,
  }),
  material.fabric("fabric-jute", ph("hessian_230"), ["Juta", "Jute", "Yute"]),
];

const OTHER: readonly MaterialSource[] = [
  material.other("brick-beige", acg("Bricks105"), [
    "Tijolo aparente claro",
    "Light face brick",
    "Ladrillo visto claro",
  ]),
  material.other("brick-red", ph("large_red_bricks"), [
    "Tijolinho aparente",
    "Red face brick",
    "Ladrillo visto rojo",
  ]),
  material.other("brick-painted", ph("painted_brick"), [
    "Tijolo pintado",
    "Painted brick",
    "Ladrillo pintado",
  ]),
  material.other("roof-clay", acg("RoofingTiles006"), [
    "Telha cerâmica",
    "Clay roof tile",
    "Teja cerámica",
  ]),
  material.other(
    "grass-emerald",
    acg("Grass004"),
    ["Grama esmeralda", "Emerald grass", "Césped esmeralda"],
    { tags: ["gramado", "jardim"] },
  ),
  material.other(
    "grass-dense",
    acg("Grass001"),
    ["Grama são-carlos", "Dense broadleaf grass", "Césped denso"],
    { tags: ["gramado", "jardim"] },
  ),
  material.other("grass-short", acg("Grass005"), ["Grama curta", "Short lawn", "Césped corto"], {
    size: 1.4,
    tags: ["gramado", "jardim"],
  }),
  material.other(
    "gravel-white",
    acg("Gravel023"),
    ["Pedrisco branco", "White gravel", "Grava blanca"],
    { tags: ["jardim", "seixo"] },
  ),
  material.other("gravel-grey", acg("Gravel022"), ["Brita cinza", "Grey gravel", "Grava gris"], {
    tags: ["jardim"],
  }),
  material.other("asphalt", acg("Asphalt033"), ["Asfalto", "Asphalt", "Asfalto"]),
  material.other(
    "pavers-square",
    acg("PavingStones136"),
    ["Piso de concreto quadrado", "Square concrete pavers", "Adoquín cuadrado"],
    { size: 2, tags: ["calçada", "externo"] },
  ),
  material.other(
    "pavers-blocks",
    acg("PavingStones128"),
    ["Bloquete de concreto", "Concrete block pavers", "Adoquín de hormigón"],
    { tags: ["calçada", "externo"] },
  ),
  material.other(
    "cobblestone",
    acg("PavingStones150"),
    ["Pedra portuguesa", "Cobblestone", "Empedrado"],
    { tags: ["calçada", "externo"] },
  ),
  material.other("wicker-weave", acg("Wicker004"), ["Palhinha", "Wicker weave", "Rejilla"]),
  material.other(
    "wicker-light",
    acg("Wicker010A"),
    ["Vime claro", "Light wicker", "Mimbre claro"],
    { size: 0.5 },
  ),
  material.other("bamboo", acg("Bamboo001B"), ["Bambu", "Bamboo", "Bambú"]),
  material.other("cork", acg("Cork002"), ["Cortiça", "Cork", "Corcho"], { size: 0.5 }),
  material.other(
    "terrazzo-white",
    acg("Terrazzo001"),
    ["Granilite branco", "White terrazzo", "Terrazo blanco"],
    { size: 1.5 },
  ),
  material.other(
    "terrazzo-black-white",
    acg("Terrazzo005"),
    ["Granilite preto e branco", "Black and white terrazzo", "Terrazo blanco y negro"],
    { size: 1.5 },
  ),
  material.other("terrazzo-beige", acg("Terrazzo019L"), [
    "Granilite bege",
    "Beige terrazzo",
    "Terrazo beige",
  ]),
  material.other(
    "terrazzo-colour",
    acg("Terrazzo013"),
    ["Granilite colorido", "Colourful terrazzo", "Terrazo de colores"],
    { size: 1.5 },
  ),
];

export const WALL_OTHER_MATERIALS: readonly MaterialSource[] = [
  ...PAINT,
  ...PAINT_COLOURS,
  ...FABRIC,
  ...OTHER,
];
