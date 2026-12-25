import { createModel, putAsset, updateProject, type AssetId, type Model } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { projectMaterial, projectMaterialEntry, setProjectMaterials } from "./project-materials.ts";

const COLOR = "00000000-0000-4000-8000-000000000003" as AssetId;
const NORMAL = "00000000-0000-4000-8000-000000000004" as AssetId;
const MESH = "00000000-0000-4000-8000-000000000005" as AssetId;
const context = { registry: { validate: () => ({ ok: true }) } } as never;

const run = (model: Model, command: ReturnType<typeof putAsset>): Model => {
  const applied = command.apply(model, context);
  if (!applied.ok) throw new Error(JSON.stringify(applied.error));
  return applied.value.model;
};

const MATERIAL = {
  name: "Tijolo",
  color: COLOR,
  normal: NORMAL,
  roughnessMap: MESH,
  size: [1.2, 0.6] as const,
  roughness: 0.7,
  metalness: 0,
  average: [0.6, 0.3, 0.2] as const,
};

const withMaterial = (): Model => {
  let model = createModel({ id: "00000000-0000-4000-8000-000000000001" as never, name: "Casa" });
  model = run(model, putAsset({ id: COLOR, mime: "image/png", data: "iVBORw0KGgo=" }));
  model = run(model, putAsset({ id: NORMAL, mime: "image/jpeg", data: "/9j/4AAQ" }));
  model = run(model, putAsset({ id: MESH, mime: "model/gltf-binary", data: "Z2xURg==" }));
  return run(model, updateProject({ materials: [MATERIAL] }));
};

describe("the project's own materials in the realistic views (M8)", () => {
  it("reads an imported material as a catalog entry with data addresses", () => {
    const entry = projectMaterialEntry(withMaterial(), `asset:${COLOR}`);
    expect(entry?.maps.color?.file).toBe("data:image/png;base64,iVBORw0KGgo=");
    expect(entry?.maps.normal?.file.startsWith("data:image/jpeg;base64,")).toBe(true);
    // A model file is never read as a picture.
    expect(entry?.maps.orm).toBeUndefined();
    expect(entry).toMatchObject({ size: [1.2, 0.6], roughness: 0.7, color: [0.6, 0.3, 0.2] });
  });

  it("finds nothing for another id, a missing material or a missing picture", () => {
    const model = withMaterial();
    expect(projectMaterialEntry(model, "marble-carrara")).toBeUndefined();
    expect(projectMaterialEntry(model, `asset:${NORMAL}`)).toBeUndefined();
    const bare = createModel({
      ...model.project,
      materials: [{ ...MATERIAL, color: MESH }],
    });
    expect(projectMaterialEntry(bare, `asset:${MESH}`)).toBeUndefined();
  });

  it("resolves through the open project", () => {
    setProjectMaterials(withMaterial());
    expect(projectMaterial(`asset:${COLOR}`)?.id).toBe(`asset:${COLOR}`);
    setProjectMaterials(undefined);
    expect(projectMaterial(`asset:${COLOR}`)).toBeUndefined();
  });
});
