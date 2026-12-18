import { mkdir as defaultMkdir, stat as defaultStat } from "node:fs/promises";
import defaultConfig from "../config.mjs";
import defaultTempDir from "../files/temp-directory.mjs";
import defaultDownload from "../files/transfer.mjs";
import defaultExtract from "../files/extractor.mjs";
import { rm as defaultRm } from "node:fs/promises";
import defaultSchema from "../schema.mjs";
import defaultDb from "../mysql/connection.mjs";
import defaultDumpTable from "../mysql/table/dumper.mjs";
import defaultImportSqlite from "../sqlite.mjs";
import defaultAtomicArchive from "../archive/atomic.mjs";
import defaultGzipFile from "../archive/gzip.mjs";
import defaultTarGz from "../archive/tar.mjs";

export const defaultDependencies = {
  config: defaultConfig,
  mkdir: defaultMkdir,
  stat: defaultStat,
  tempDir: defaultTempDir,
  download: defaultDownload,
  extract: defaultExtract,
  rm: defaultRm,
  schema: defaultSchema,
  db: defaultDb,
  dumpTable: defaultDumpTable,
  tarGz: defaultTarGz,
  atomicArchive: defaultAtomicArchive,
  importSqlite: defaultImportSqlite,
  gzipFile: defaultGzipFile,
};
