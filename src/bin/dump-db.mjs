import path from "node:path";
import withCleanup from "../with-cleanup.mjs";
import { mkdir, mkdtemp, rm, stat } from "node:fs/promises";
import config from "../config.mjs";
import listTables from "../mysql/table/list.mjs";
import dumpTable from "../mysql/table/dumper.mjs";
import atomicArchive from "../archive/atomic.mjs";
import tarGz from "../archive/tar.mjs";

const defaultDependencies = {
  config,
  mkdir,
  mkdtemp,
  rm,
  stat,
  listTables,
  dumpTable,
  tarGz,
  atomicArchive,
};

export default async function dumpDatabase(dbName, deps = {}) {
  if (!dbName || !/^[A-Za-z0-9_$]+$/.test(dbName)) {
    throw new Error("Usage: node bin/dump_db.mjs <db_name>");
  }
  const d = { ...defaultDependencies, ...deps };
  const c = d.config({ driver: "mysql" });
  const archive = path.resolve(c.exportDir, dbName + ".sql.tar.gz");
  await d.mkdir(c.exportDir, { recursive: true });
  const work = await d.mkdtemp(path.resolve(c.exportDir, ".fc2s-dump-"));
  return withCleanup(
    async () => {
      const dumpDir = path.join(work, dbName);
      await d.mkdir(dumpDir);
      const tables = await d.listTables(c, dbName);
      for (const table of tables) {
        if (!/^[A-Za-z0-9_$]+$/.test(table)) throw new Error(`Unsafe table name: ${table}`);
        await d.dumpTable(c, dbName, table, path.join(dumpDir, `${table}.sql`));
      }

      await d.atomicArchive(archive, (temporary) => d.tarGz(temporary, dumpDir), {
        stat: d.stat,
      });
      return archive;
    },
    () => d.rm(work, { recursive: true, force: true }),
    "Dump and cleanup failed",
  );
}
