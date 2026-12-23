/**
 * The project's list of finishes (M3.8): the codes rooms refer to (P1 floor, R1 wall...) with
 * their description, as printed in the finishes legend. An empty code removes the finish.
 * Pure; the panel applies the new list with updateProject (rule 2).
 */
import { FINISH_KINDS, type Finish, type FinishKind } from "@grafita/core";
import type { Field } from "./element-fields.ts";

/** Code prefixes of new finishes: P (piso), R (revestimento), F (forro), RD (rodapé). */
const PREFIX: Readonly<Record<FinishKind, string>> = {
  floor: "P",
  wall: "R",
  ceiling: "F",
  baseboard: "RD",
};

export const finishFields = (finishes: readonly Finish[]): readonly Field[] => [
  ...finishes.flatMap((finish, i) => [
    {
      key: `finish.${String(i)}.code`,
      labelKey: `finish.${finish.kind}`,
      kind: "text" as const,
      value: finish.code,
    },
    {
      key: `finish.${String(i)}.name`,
      labelKey: "properties.finishName",
      kind: "text" as const,
      value: finish.name,
    },
  ]),
  {
    key: "finish.add",
    labelKey: "properties.addFinish",
    kind: "select",
    value: "",
    options: [
      { value: "", label: "properties.sheet.choose" },
      ...FINISH_KINDS.map((kind) => ({ value: kind, label: `finish.${kind}` })),
    ],
  },
];

const nextCode = (finishes: readonly Finish[], kind: FinishKind): string => {
  const used = new Set(finishes.map((f) => f.code));
  let n = 1;
  while (used.has(`${PREFIX[kind]}${String(n)}`)) n += 1;
  return `${PREFIX[kind]}${String(n)}`;
};

const isKind = (raw: string): raw is FinishKind =>
  (FINISH_KINDS as readonly string[]).includes(raw);

/** The list after an edit of `key`, or undefined when nothing changes. */
export const finishChange = (
  finishes: readonly Finish[],
  key: string,
  raw: string,
): readonly Finish[] | undefined => {
  if (key === "finish.add") {
    return isKind(raw)
      ? [...finishes, { code: nextCode(finishes, raw), kind: raw, name: "" }]
      : undefined;
  }
  const [, index, part] = key.split(".");
  const i = Number(index);
  const finish = finishes[i];
  if (finish === undefined) return undefined;
  const value = raw.trim();
  if (part === "code")
    return value === "" ? finishes.toSpliced(i, 1) : finishes.with(i, { ...finish, code: value });
  return part === "name" ? finishes.with(i, { ...finish, name: value }) : undefined;
};
