import path from "node:path";
import log from "../debug.mjs";
import csvForTable from "./csv-for-table.mjs";
import buildTable from "./sql-builder.mjs";

export default function buildTables(dir, { file, rows }, dataFiles) {
  const result = [];
  const groups = new Map();
  for (const item of rows) {
    const row = item.record;
    log("schema row", { file, line: item.info.lines, fields: row.length, first: row[0] });
    if (!row[0] || row[0] === "CSV File") continue;
    if (!groups.has(row[0])) groups.set(row[0], []);
    groups.get(row[0]).push(row);
  }

  for (const [table, columns] of groups) {
    const filename = csvForTable(table, dataFiles);
    if (!filename) {
      log("skipping schema table without CSV", { table });
      continue;
    }
    const csv = path.join(dir, filename);
    result.push(buildTable(table, csv, columns));
    log("schema table", { table, columns: columns.length, csv });
  }
  return result;
}
