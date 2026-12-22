/**
 * The approved icon library (design board "Barra, menus e ícones · biblioteca"): one SVG per
 * icon, one folder per section of the board. Bundled with the app, so nothing loads from the
 * network. Clay icons are raster in the design; their SVG embeds the full-resolution cell.
 */
const files = import.meta.glob<string>("./library/*/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});

export type IconSection =
  "building" | "draw" | "modify" | "file" | "view3d" | "symbols" | "guides" | "status";

/** "section/name", e.g. "building/wall". */
export type IconRef = `${IconSection}/${string}`;

const PREFIX = "./library/";
const urls = new Map(
  Object.entries(files).map(([path, url]) => [path.slice(PREFIX.length, -".svg".length), url]),
);

export const iconUrl = (icon: IconRef): string | undefined => urls.get(icon);

export const libraryIcons = (): readonly string[] => [...urls.keys()];

/** Clay 3D icons (section "build") sit slightly larger than their box, as on the board. */
export const isClay = (icon: IconRef): boolean => icon.startsWith("building/");
