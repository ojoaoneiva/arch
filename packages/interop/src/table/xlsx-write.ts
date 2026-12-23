/**
 * XLSX of a schedule (M5.3): the smallest Office Open XML workbook spreadsheets open, one sheet,
 * numbers as numbers and text as inline strings, zipped with fflate (MIT). The header row is
 * bold. Text is escaped for XML and characters XML 1.0 forbids are dropped. The zip carries a
 * fixed date so the same schedule gives the same bytes.
 */
import { strToU8, zipSync } from "fflate";
import { inertText, type Table, type TableCell } from "./table-types.ts";

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = "http://schemas.openxmlformats.org";
const FIXED_DATE = new Date(Date.UTC(2000, 0, 1));

const escapeXml = (text: string): string =>
  text
    // eslint-disable-next-line no-control-regex -- the control characters XML 1.0 forbids
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** Column letters: 0 → A, 25 → Z, 26 → AA. */
export const columnName = (index: number): string => {
  let n = index + 1;
  let name = "";
  while (n > 0) {
    const rest = (n - 1) % 26;
    name = String.fromCharCode(65 + rest) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
};

/** Excel sheet names: at most 31 characters, none of : \ / ? * [ ]. */
export const sheetName = (name: string): string => {
  const clean = name
    .replace(/[:\\/?*[\]]/g, " ")
    .trim()
    .slice(0, 31);
  return clean === "" ? "Sheet1" : clean;
};

const cell = (value: TableCell, ref: string, style: string): string => {
  if (typeof value === "number")
    return Number.isFinite(value) ? `<c r="${ref}"${style}><v>${String(value)}</v></c>` : "";
  const text = escapeXml(inertText(value));
  return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${text}</t></is></c>`;
};

const sheetXml = (table: Table): string => {
  const rows = [table.header, ...table.rows].map((row, r) => {
    const style = r === 0 ? ' s="1"' : "";
    const cells = row.map((v, c) => cell(v, `${columnName(c)}${String(r + 1)}`, style)).join("");
    return `<row r="${String(r + 1)}">${cells}</row>`;
  });
  return `${XML}<worksheet xmlns="${NS}/spreadsheetml/2006/main"><sheetData>${rows.join("")}</sheetData></worksheet>`;
};

const parts = (table: Table): Record<string, string> => ({
  "[Content_Types].xml": `${XML}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
  "_rels/.rels": `${XML}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  "xl/workbook.xml": `${XML}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets><sheet name="${escapeXml(sheetName(table.name))}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  "xl/_rels/workbook.xml.rels": `${XML}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
  "xl/styles.xml": `${XML}<styleSheet xmlns="${NS}/spreadsheetml/2006/main"><fonts count="2"><font/><font><b/></font></fonts><fills count="1"><fill/></fills><borders count="1"><border/></borders><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`,
  "xl/worksheets/sheet1.xml": sheetXml(table),
});

export const writeXlsx = (table: Table): Uint8Array => {
  const files = Object.fromEntries(
    Object.entries(parts(table)).map(([path, xml]): [string, Uint8Array] => [path, strToU8(xml)]),
  );
  return zipSync(files, { mtime: FIXED_DATE, level: 6 });
};
