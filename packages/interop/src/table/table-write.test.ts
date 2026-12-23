import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { writeCsv } from "./csv-write.ts";
import { columnName, sheetName, writeXlsx } from "./xlsx-write.ts";
import type { Table } from "./table-types.ts";

const table: Table = {
  name: "Quadro de áreas",
  header: ["Ambiente", "Área (m²)"],
  rows: [
    ["Sala; estar", 18.5],
    ['Quarto "1"', 9],
    ["=HYPERLINK(1)", Number.NaN],
  ],
};

describe("CSV", () => {
  it("uses a semicolon with the decimal comma, quotes and neutralises formulas", () => {
    const csv = writeCsv(table, { decimal: "," });
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv.slice(1).split("\r\n")).toEqual([
      "Ambiente;Área (m²)",
      '"Sala; estar";18,5',
      '"Quarto ""1""";9',
      "'=HYPERLINK(1);",
      "",
    ]);
    expect(writeCsv(table, { decimal: "." }).split("\r\n")[1]).toBe("Sala; estar,18.5");
  });
});

describe("XLSX", () => {
  it("writes a workbook with numbers, escaped text and a safe sheet name", () => {
    const files = unzipSync(writeXlsx({ ...table, rows: [...table.rows, ["a<b&c\u0001", 1]] }));
    expect(Object.keys(files).sort()).toContain("xl/worksheets/sheet1.xml");
    const sheet = strFromU8(files["xl/worksheets/sheet1.xml"] ?? new Uint8Array());
    expect(sheet).toContain('<c r="B2"><v>18.5</v></c>');
    expect(sheet).toContain("a&lt;b&amp;c</t>");
    expect(sheet).toContain("'=HYPERLINK(1)");
    expect(sheet).toContain('<c r="A1" t="inlineStr" s="1">');
    const workbook = strFromU8(files["xl/workbook.xml"] ?? new Uint8Array());
    expect(workbook).toContain('name="Quadro de áreas"');
    expect(writeXlsx(table)).toEqual(writeXlsx(table));
  });

  it("names columns and sheets as Excel does", () => {
    expect([0, 25, 26, 701, 702].map(columnName)).toEqual(["A", "Z", "AA", "ZZ", "AAA"]);
    expect(sheetName("a/b:c[1]")).toBe("a b c 1");
    expect(sheetName("  ")).toBe("Sheet1");
    expect(sheetName("x".repeat(40))).toHaveLength(31);
  });
});
