/**
 * The trees the vegetation element grows at run time with ez-tree (ADR-059), listed in the
 * library next to the model files: the same panel places both. The ipês are ez-tree crowns
 * in bloom (yellow and purple leaf tint), the trees Brazilian projects ask for most.
 */
import type { Names } from "./source-types.ts";

export interface SpeciesSource {
  readonly id: string;
  readonly species: string;
  readonly category: "tree" | "shrub";
  readonly preset: string;
  readonly names: Names;
  readonly tags: readonly string[];
}

const names = ([pt, en, es]: readonly [string, string, string]): Names => ({ pt, en, es });

export const SPECIES: readonly SpeciesSource[] = [
  {
    id: "tree-oak",
    species: "oak",
    category: "tree",
    preset: "Oak Medium",
    names: names(["Carvalho", "Oak", "Roble"]),
    tags: ["temperada", "copa larga"],
  },
  {
    id: "tree-ash",
    species: "ash",
    category: "tree",
    preset: "Ash Medium",
    names: names(["Freixo", "Ash", "Fresno"]),
    tags: ["temperada"],
  },
  {
    id: "tree-aspen",
    species: "aspen",
    category: "tree",
    preset: "Aspen Medium",
    names: names(["Álamo", "Aspen", "Álamo temblón"]),
    tags: ["esguia"],
  },
  {
    id: "tree-pine",
    species: "pine",
    category: "tree",
    preset: "Pine Medium",
    names: names(["Pinheiro", "Pine", "Pino"]),
    tags: ["conífera"],
  },
  {
    id: "tree-ipe-yellow",
    species: "ipe-yellow",
    category: "tree",
    preset: "Ash Medium",
    names: names(["Ipê-amarelo", "Yellow trumpet tree", "Lapacho amarillo"]),
    tags: ["nativa", "florida", "tropical"],
  },
  {
    id: "tree-ipe-purple",
    species: "ipe-purple",
    category: "tree",
    preset: "Ash Medium",
    names: names(["Ipê-roxo", "Pink trumpet tree", "Lapacho rosado"]),
    tags: ["nativa", "florida", "tropical"],
  },
  {
    id: "shrub-bush",
    species: "bush",
    category: "shrub",
    preset: "Bush 1",
    names: names(["Arbusto", "Bush", "Arbusto"]),
    tags: ["ornamental"],
  },
];
