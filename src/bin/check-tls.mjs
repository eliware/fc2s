import assert from "node:assert/strict";
import { lookup } from "node:dns/promises";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";

import db from "../mysql/connection.mjs";
import dumpTable from "../mysql/table/dumper.mjs";
import withCleanup from "../with-cleanup.mjs";

const defaults = { lookup, mkdtemp, rm, writeFile, db, dumpTable };
export default async function checkTls(settings, dependencies) {
  const d = { ...defaults, ...dependencies };
  if (!settings.sslCa) throw new Error("Set MYSQL_TLS_CA_FILE to run the TLS integration check");
  const addresses = await d.lookup(settings.host, { all: true });
  if (
    !addresses.some(({ address }) => address === "127.0.0.1") ||
    addresses.some(({ address }) => !["127.0.0.1", "::1"].includes(address))
  ) {
    throw new Error("Use a local MYSQL_HOST with IPv4 for the TLS check.");
  }
  async function rejectConnection(options) {
    let unexpected;
    try {
      unexpected = await d.db(options);
    } catch {
      return;
    }
    await unexpected.end();
    throw new Error("MySQL accepted an invalid TLS connection.");
  }
  const database = "NASR_TLS_CHECK_" + randomBytes(6).toString("hex");
  const temp = await d.mkdtemp(path.join(tmpdir(), "fc2s-mysql-tls-"));
  await withCleanup(
    async () => {
      const badCa = path.join(temp, "invalid-ca.pem");
      const csv = path.join(temp, "row.csv");
      const dump = path.join(temp, "table.sql");
      await d.writeFile(badCa, "not a certificate");
      await rejectConnection({ ...settings, sslCa: badCa });
      await rejectConnection({ ...settings, host: "127.0.0.1" });
      const connection = await d.db(settings);
      await withCleanup(
        async () => {
          await connection.query("CREATE DATABASE `" + database + "`");
          await withCleanup(
            async () => {
              await connection.query(
                `CREATE TABLE \`${database}\`.tls_check (value VARCHAR(40) NOT NULL)`,
              );
              await d.writeFile(csv, "verified-tls-import\n");
              await connection.query(
                `LOAD DATA LOCAL INFILE '${csv}' INTO TABLE \`${database}\`.tls_check FIELDS TERMINATED BY ',' LINES TERMINATED BY '\\n' (value)`,
              );
              const [rows] = await connection.query(`SELECT value FROM \`${database}\`.tls_check`);
              assert.deepEqual(rows, [{ value: "verified-tls-import" }]);

              await d.dumpTable(settings, database, "tls_check", dump);
            },
            () => connection.query("DROP DATABASE IF EXISTS `" + database + "`"),
            "TLS check and database cleanup failed",
          );
        },
        () => connection.end(),
        "TLS check and connection cleanup failed",
      );
    },
    () => d.rm(temp, { recursive: true, force: true }),
    "TLS check and file cleanup failed",
  );
}
