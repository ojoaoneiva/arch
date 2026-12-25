/**
 * Curated decoration, landscaping and urban models (M8), all from Poly Haven (CC0). Lamps say
 * where their light comes from (mm above the base); wall pieces say how they mount.
 */
import { ph } from "./model-helpers.ts";
import type { ModelSource } from "./source-types.ts";

const DECOR: readonly ModelSource[] = [
  ph.decor(
    "vase-ceramic-a",
    "ceramic_vase_01",
    ["Vaso cerâmico", "Ceramic vase", "Jarrón cerámico"],
    { mount: "table" },
  ),
  ph.decor(
    "vase-ceramic-b",
    "ceramic_vase_02",
    ["Vaso cerâmico baixo", "Low ceramic vase", "Jarrón cerámico bajo"],
    { mount: "table" },
  ),
  ph.decor(
    "vase-ceramic-c",
    "ceramic_vase_03",
    ["Vaso cerâmico esguio", "Slim ceramic vase", "Jarrón cerámico esbelto"],
    { mount: "table" },
  ),
  ph.decor(
    "vase-ceramic-d",
    "ceramic_vase_04",
    ["Vaso cerâmico bojudo", "Round ceramic vase", "Jarrón cerámico redondo"],
    { mount: "table" },
  ),
  ph.decor(
    "vase-antique",
    "antique_ceramic_vase_01",
    ["Vaso antigo", "Antique vase", "Jarrón antiguo"],
    { mount: "table" },
  ),
  ph.decor("vase-brass", "brass_vase_01", ["Vaso de latão", "Brass vase", "Jarrón de latón"], {
    mount: "table",
  }),
  ph.decor("wicker-basket", "wicker_basket_01", [
    "Cesto de vime",
    "Wicker basket",
    "Cesta de mimbre",
  ]),
  ph.decor(
    "books-encyclopedia",
    "book_encyclopedia_set_01",
    ["Coleção de livros", "Book set", "Colección de libros"],
    { mount: "table" },
  ),
  ph.decor(
    "frame-a",
    "hanging_picture_frame_01",
    ["Quadro vertical", "Portrait frame", "Cuadro vertical"],
    { mount: "wall" },
  ),
  ph.decor(
    "frame-b",
    "hanging_picture_frame_02",
    ["Quadro horizontal", "Landscape frame", "Cuadro horizontal"],
    { mount: "wall" },
  ),
  ph.decor(
    "frame-ornate",
    "fancy_picture_frame_02",
    ["Moldura ornamentada", "Ornate frame", "Marco ornamentado"],
    { mount: "wall" },
  ),
  ph.decor(
    "mirror-ornate",
    "ornate_mirror_01",
    ["Espelho com moldura", "Framed mirror", "Espejo con marco"],
    { mount: "wall" },
  ),
  ph.decor(
    "wall-clock",
    "vintage_telephone_wall_clock",
    ["Relógio de parede", "Wall clock", "Reloj de pared"],
    { mount: "wall" },
  ),
  ph.decor("bust", "marble_bust_01", ["Busto de mármore", "Marble bust", "Busto de mármol"], {
    mount: "table",
  }),
  ph.decor(
    "candlestick",
    "wooden_candlestick",
    ["Castiçal de madeira", "Wooden candlestick", "Candelabro de madera"],
    { mount: "table" },
  ),
  ph.decor("jug", "metal_jug", ["Jarra de metal", "Metal jug", "Jarra de metal"], {
    mount: "table",
  }),
];

const LANDSCAPE: readonly ModelSource[] = [
  ph.landscape("boulder", "boulder_01", ["Rocha grande", "Large boulder", "Roca grande"]),
  ph.landscape("boulder-flat", "namaqualand_boulder_02", [
    "Rocha achatada",
    "Flat boulder",
    "Roca plana",
  ]),
  ph.landscape(
    "boulder-tall",
    "namaqualand_boulder_04",
    ["Rocha alta", "Tall boulder", "Roca alta"],
    { budget: 10_000 },
  ),
  ph.landscape("rock-medium", "namaqualand_boulder_05", [
    "Pedra média",
    "Medium rock",
    "Piedra mediana",
  ]),
  ph.landscape("rock-small", "namaqualand_boulder_06", [
    "Pedra pequena",
    "Small rock",
    "Piedra pequeña",
  ]),
  ph.landscape(
    "rocks-scatter",
    "namaqualand_rocks_01",
    ["Pedras soltas", "Scattered rocks", "Piedras sueltas"],
    { split: true },
  ),
  ph.landscape("stones", "namaqualand_stones_01", ["Seixos", "Pebbles", "Guijarros"], {
    split: true,
  }),
  ph.landscape("planter-long", "planter_box_01", [
    "Floreira comprida",
    "Long planter",
    "Jardinera larga",
  ]),
  ph.landscape("planter-wide", "planter_box_02", [
    "Floreira larga",
    "Wide planter",
    "Jardinera ancha",
  ]),
  ph.landscape("planter-tall", "planter_box_03", [
    "Floreira alta",
    "Tall planter",
    "Jardinera alta",
  ]),
  ph.landscape("pot-clay", "planter_pot_clay", ["Vaso de barro", "Clay pot", "Maceta de barro"]),
  ph.landscape("pot-ceramic", "ceramic_pot", [
    "Vaso cerâmico largo",
    "Wide ceramic pot",
    "Maceta cerámica ancha",
  ]),
  ph.landscape("fire-pit", "stone_fire_pit", [
    "Fogueira de pedra",
    "Stone fire pit",
    "Fogata de piedra",
  ]),
];

const URBAN: readonly ModelSource[] = [
  ph.urban("street-lamp", "street_lamp_01", ["Poste de iluminação", "Street lamp", "Farola"], {
    emitter: 3700,
  }),
  ph.urban(
    "garden-lamp",
    "street_lamp_02",
    ["Poste de jardim", "Garden lamp post", "Farola de jardín"],
    { emitter: 1550 },
  ),
  ph.urban("bench-wood", "painted_wooden_bench", [
    "Banco de madeira",
    "Wooden bench",
    "Banco de madera",
  ]),
  ph.urban("bench-street", "modular_street_seating", [
    "Banco urbano",
    "Street seating",
    "Banco urbano",
  ]),
  ph.urban("picnic-table", "wooden_picnic_table", [
    "Mesa de piquenique",
    "Picnic table",
    "Mesa de picnic",
  ]),
  ph.urban("trash-can", "metal_trash_can", ["Lixeira", "Trash can", "Papelera"]),
  ph.urban("fire-hydrant", "fire_hydrant", ["Hidrante", "Fire hydrant", "Hidrante"]),
  ph.urban("road-barrier", "concrete_road_barrier", [
    "Barreira de concreto",
    "Concrete barrier",
    "Barrera de hormigón",
  ]),
  ph.urban("iron-gate", "large_iron_gate", ["Portão de ferro", "Iron gate", "Portón de hierro"]),
];

export const DECOR_OUTDOOR_MODELS: readonly ModelSource[] = [...DECOR, ...LANDSCAPE, ...URBAN];
