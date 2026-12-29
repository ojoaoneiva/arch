/**
 * Wet areas (M10.3): the plan draws floor tiles only where the floor gets wet. The room says so
 * itself (Properties) or its name does. The words are data, one list per interface language,
 * all searched: a project keeps its room names whatever language the interface is in.
 */
import type { RoomProps } from "@grafita/core";

const WET_WORDS: Readonly<Record<string, readonly string[]>> = {
  "pt-BR": ["banho", "banheiro", "lavabo", "cozinha", "area de servico", "lavanderia", "wc"],
  en: ["bath", "bathroom", "toilet", "restroom", "powder room", "kitchen", "laundry", "utility"],
  es: ["bano", "aseo", "cocina", "lavadero", "lavanderia", "area de servicio"],
};

/** Lower case, without accents and with single spaces, padded so words can be found whole. */
const plain = (text: string): string =>
  ` ${text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;

/** Whether a room called `name` is a wet area. */
export const isWetName = (name: string): boolean => {
  const text = plain(name);
  // "banhos" counts as "banho".
  return Object.values(WET_WORDS)
    .flat()
    .some((word) => text.includes(` ${word} `) || text.includes(` ${word}s `));
};

export const isWetArea = (room: Pick<RoomProps, "name" | "wetArea">): boolean =>
  room.wetArea ?? isWetName(room.name);
