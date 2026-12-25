/**
 * Curated object models (M8): furniture and lighting from Poly Haven (CC0), then the
 * decoration, landscaping and urban ones. Lamps say where their light comes from (mm above
 * the base) for the night view; ceiling and wall pieces say how they mount.
 */
import { DECOR_OUTDOOR_MODELS } from "./models-decor-outdoor.ts";
import { ph } from "./model-helpers.ts";
import type { ModelSource } from "./source-types.ts";

const FURNITURE: readonly ModelSource[] = [
  ph.furniture("sofa-two-seat", "Sofa_01", [
    "Sofá de dois lugares",
    "Two-seat sofa",
    "Sofá de dos plazas",
  ]),
  ph.furniture("sofa-modern", "sofa_02", ["Sofá moderno", "Modern sofa", "Sofá moderno"]),
  ph.furniture("sofa-three-seat", "sofa_03", [
    "Sofá de três lugares",
    "Three-seat sofa",
    "Sofá de tres plazas",
  ]),
  ph.furniture("armchair-classic", "ArmChair_01", [
    "Poltrona clássica",
    "Classic armchair",
    "Sillón clásico",
  ]),
  ph.furniture("armchair-lounge", "mid_century_lounge_chair", [
    "Poltrona lounge",
    "Lounge chair",
    "Butaca lounge",
  ]),
  ph.furniture("armchair-modern", "modern_arm_chair_01", [
    "Poltrona moderna",
    "Modern armchair",
    "Sillón moderno",
  ]),
  ph.furniture("armchair-green", "GreenChair_01", [
    "Poltrona verde",
    "Green armchair",
    "Sillón verde",
  ]),
  ph.furniture("rocking-chair", "Rockingchair_01", [
    "Cadeira de balanço",
    "Rocking chair",
    "Mecedora",
  ]),
  ph.furniture("ottoman", "Ottoman_01", ["Pufe", "Ottoman", "Puf"]),
  ph.furniture("coffee-table-round", "coffee_table_round_01", [
    "Mesa de centro redonda",
    "Round coffee table",
    "Mesa de centro redonda",
  ]),
  ph.furniture("coffee-table-modern", "modern_coffee_table_01", [
    "Mesa de centro moderna",
    "Modern coffee table",
    "Mesa de centro moderna",
  ]),
  ph.furniture("coffee-table-square", "modern_coffee_table_02", [
    "Mesa de centro quadrada",
    "Square coffee table",
    "Mesa de centro cuadrada",
  ]),
  ph.furniture("side-table", "side_table_01", ["Mesa lateral", "Side table", "Mesa auxiliar"]),
  ph.furniture("side-table-tall", "side_table_tall_01", [
    "Mesa lateral alta",
    "Tall side table",
    "Mesa auxiliar alta",
  ]),
  ph.furniture("dining-table", "dining_table", [
    "Mesa de jantar",
    "Dining table",
    "Mesa de comedor",
  ]),
  ph.furniture("round-table", "round_wooden_table_02", [
    "Mesa redonda",
    "Round table",
    "Mesa redonda",
  ]),
  ph.furniture("dining-chair", "dining_chair_02", [
    "Cadeira de jantar",
    "Dining chair",
    "Silla de comedor",
  ]),
  ph.furniture("wooden-chair", "gallinera_chair", [
    "Cadeira de madeira",
    "Wooden chair",
    "Silla de madera",
  ]),
  ph.furniture("plastic-chair", "plastic_monobloc_chair_01", [
    "Cadeira plástica",
    "Plastic chair",
    "Silla de plástico",
  ]),
  ph.furniture("bar-stool", "bar_chair_round_01", ["Banqueta alta", "Bar stool", "Taburete alto"]),
  ph.furniture("stool", "wooden_stool_01", ["Banco baixo", "Low stool", "Taburete bajo"]),
  ph.furniture("sideboard", "modern_wooden_cabinet", [
    "Rack de madeira",
    "Wooden sideboard",
    "Aparador de madera",
  ]),
  ph.furniture("console", "ClassicConsole_01", ["Aparador", "Console table", "Consola"]),
  ph.furniture("chest-of-drawers", "drawer_cabinet", [
    "Gaveteiro alto",
    "Tall chest of drawers",
    "Cajonera alta",
  ]),
  ph.furniture("nightstand", "ClassicNightstand_01", [
    "Criado-mudo",
    "Nightstand",
    "Mesita de noche",
  ]),
  ph.furniture("bookshelf", "wooden_bookshelf_worn", [
    "Estante de livros",
    "Bookshelf",
    "Librería",
  ]),
  ph.furniture("display-shelves", "wooden_display_shelves_01", [
    "Estante aberta",
    "Open shelves",
    "Estantería abierta",
  ]),
  ph.furniture("steel-shelves", "steel_frame_shelves_01", [
    "Estante metálica",
    "Steel shelves",
    "Estantería metálica",
  ]),
  ph.furniture("single-bed", "old_bed_frame", [
    "Cama de solteiro",
    "Single bed",
    "Cama individual",
  ]),
  ph.furniture("day-bed", "vintage_day_bed", ["Divã", "Day bed", "Diván"]),
  ph.furniture("office-desk", "metal_office_desk", [
    "Mesa de escritório",
    "Office desk",
    "Escritorio",
  ]),
  ph.furniture(
    "outdoor-set",
    "outdoor_table_chair_set_01",
    ["Conjunto de mesa externa", "Outdoor table set", "Conjunto de mesa exterior"],
    { tags: ["varanda", "externo"] },
  ),
];

const LIGHTING: readonly ModelSource[] = [
  ph.lighting(
    "chandelier-crystal",
    "Chandelier_01",
    ["Lustre clássico", "Classic chandelier", "Lámpara de araña"],
    { mount: "ceiling", emitter: 250 },
  ),
  ph.lighting(
    "chandelier-brass",
    "Chandelier_02",
    ["Lustre de latão", "Brass chandelier", "Lámpara de latón"],
    { mount: "ceiling", emitter: 250 },
  ),
  ph.lighting(
    "chandelier-candles",
    "Chandelier_03",
    ["Lustre de velas", "Candle chandelier", "Lámpara de velas"],
    { mount: "ceiling", emitter: 300 },
  ),
  ph.lighting(
    "pendant-modern",
    "modern_ceiling_lamp_01",
    ["Pendente moderno", "Modern pendant", "Colgante moderno"],
    { mount: "ceiling", emitter: 150 },
  ),
  ph.lighting(
    "pendant-industrial",
    "hanging_industrial_lamp",
    ["Pendente industrial", "Industrial pendant", "Colgante industrial"],
    { mount: "ceiling", emitter: 150 },
  ),
  ph.lighting(
    "pendant-lantern",
    "lantern_chandelier_01",
    ["Pendente lanterna", "Lantern pendant", "Colgante farol"],
    { mount: "ceiling", emitter: 250 },
  ),
  ph.lighting(
    "pendant-cage",
    "caged_hanging_light",
    ["Pendente aramado", "Caged pendant", "Colgante enrejado"],
    { mount: "ceiling", emitter: 200 },
  ),
  ph.lighting(
    "desk-lamp",
    "desk_lamp_arm_01",
    ["Luminária de mesa articulada", "Arm desk lamp", "Lámpara de escritorio"],
    { mount: "table", emitter: 600 },
  ),
  ph.lighting(
    "table-lamp-pipe",
    "industrial_pipe_lamp",
    ["Luminária de mesa industrial", "Industrial table lamp", "Lámpara de mesa industrial"],
    { mount: "table", emitter: 300 },
  ),
  ph.lighting(
    "wall-lamp",
    "industrial_wall_lamp",
    ["Arandela industrial", "Industrial wall lamp", "Aplique industrial"],
    { mount: "wall", emitter: 200 },
  ),
  ph.lighting(
    "wall-sconce",
    "industrial_wall_sconce",
    ["Arandela decorativa", "Wall sconce", "Aplique decorativo"],
    { mount: "wall", emitter: 200 },
  ),
  ph.lighting("oil-lamp", "vintage_oil_lamp", ["Lamparina", "Oil lamp", "Quinqué"], {
    mount: "table",
    emitter: 450,
  }),
];

export const OBJECT_MODELS: readonly ModelSource[] = [
  ...FURNITURE,
  ...LIGHTING,
  ...DECOR_OUTDOOR_MODELS,
];
