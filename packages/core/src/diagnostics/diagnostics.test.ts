import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createLogger, errorFields, type LogRecord } from "./logger.ts";
import { MAX_LOG_TEXT, redact } from "./redact.ts";

describe("redact", () => {
  it.each([
    ["failed C:\\Users\\João\\Projetos\\casa.grafita", "failed <path>"],
    ["failed c:/Users/joao/x.grafita here", "failed <path> here"],
    ["share \\\\server\\obra\\planta.dxf", "share <path>"],
    ["at open (/home/maria/projects/a.grafita:12:3)", "at open (<path>:12:3)"],
    ["mac /Users/ana/Desktop/x", "mac <path>"],
    ["load file:///C:/Users/x/a.html", "load <path>"],
    ["contact joao.silva+obra@example.com.br", "contact <email>"],
  ])("redacts %s", (input, expected) => {
    expect(redact(input)).toBe(expected);
  });

  it("redacts URLs with credentials", () => {
    // Built at runtime so the repository never contains a credential-shaped string.
    const url = ["https://admin", ":", "S3cret", "@db.example.org/x"].join("");
    expect(redact(`db ${url}`)).toBe("db <url>");
  });

  it("keeps ordinary text, ratios and relative names", () => {
    expect(redact("escala 1/50 · 18,40 m² · wall-commands.ts")).toBe(
      "escala 1/50 · 18,40 m² · wall-commands.ts",
    );
  });

  it("truncates long text", () => {
    expect(redact("x".repeat(MAX_LOG_TEXT + 50))).toHaveLength(MAX_LOG_TEXT + 1);
  });

  it("never leaks a user name from any absolute path form (property)", async () => {
    const user = fc.stringMatching(/^[A-Za-z0-9_À-ÿ-]{2,12}$/).map((name) => `Zq${name}`);
    const path = fc.tuple(user, fc.constantFrom("win", "winSlash", "posix", "mac", "unc"));
    await fc.assert(
      fc.property(path, ([name, form]) => {
        const paths: Record<string, string> = {
          win: `C:\\Users\\${name}\\obra\\casa.grafita`,
          winSlash: `D:/Users/${name}/obra/casa.grafita`,
          posix: `/home/${name}/obra/casa.grafita`,
          mac: `/Users/${name}/Desktop/casa.grafita`,
          unc: `\\\\nas\\${name}\\casa.grafita`,
        };
        const out = redact(`could not open ${String(paths[form])}: denied`);
        expect(out).not.toContain(name);
        expect(out).toBe("could not open <path>: denied");
      }),
      { numRuns: 300 },
    );
  });
});

describe("logger", () => {
  const capture = (minLevel?: "debug" | "info" | "warn" | "error") => {
    const records: LogRecord[] = [];
    const logger = createLogger(
      (r) => records.push(r),
      minLevel,
      () => new Date(0),
    );
    return { records, logger };
  };

  it("redacts event and string fields and keeps primitives", () => {
    const { records, logger } = capture();
    logger.error("open failed C:\\Users\\x\\a.grafita", {
      path: "/home/x/a/b",
      size: 3,
      ok: false,
    });
    expect(records).toEqual([
      {
        time: "1970-01-01T00:00:00.000Z",
        level: "error",
        event: "open failed <path>",
        fields: { path: "<path>", size: 3, ok: false },
      },
    ]);
  });

  it("drops records below the minimum level", () => {
    const { records, logger } = capture("warn");
    logger.debug("a");
    logger.info("b");
    logger.warn("c");
    expect(records.map((r) => r.event)).toEqual(["c"]);
  });

  it("flattens errors and other thrown values", () => {
    const fields = errorFields(new TypeError("bad"));
    expect(fields).toMatchObject({ errorName: "TypeError", errorMessage: "bad" });
    expect(errorFields("text")).toEqual({ errorType: "string" });
  });
});
