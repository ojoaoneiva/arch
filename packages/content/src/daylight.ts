/**
 * Daylight skies (M9, ADR-064): photographed skies (HDRI, OpenEXR) whose light surrounds the
 * realistic scene by day, one for a low sun and one for a high sun. Each is CC0 and bundled,
 * listed with its source like the catalog's entries (docs/05, "Ativos embutidos").
 */
export interface DaylightSky {
  readonly id: string;
  /** Served path, as the catalog's files. */
  readonly file: string;
  /** Used while the sun is lower (`low`) or higher (`high`) than about 25°. */
  readonly sun: "low" | "high";
  readonly source: {
    readonly provider: "polyhaven";
    readonly asset: string;
    readonly sha256: string;
  };
}

export const DAYLIGHT_SKIES: readonly DaylightSky[] = [
  {
    id: "spruit-sunrise",
    file: "content/hdri/spruit-sunrise.exr",
    sun: "low",
    source: {
      provider: "polyhaven",
      asset: "spruit_sunrise",
      sha256: "92b184622e5bc97ee43df837de291c0123f1d3ebbfab4a2866f43efe15a4770f",
    },
  },
  {
    id: "noon-grass",
    file: "content/hdri/noon-grass.exr",
    sun: "high",
    source: {
      provider: "polyhaven",
      asset: "noon_grass",
      sha256: "9d3a22803c83f5c463184f621de8e4e15bf90c4c2a66e2b0fee1382ac5a5a732",
    },
  },
];
