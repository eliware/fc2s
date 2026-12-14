import db from "../connection.mjs";
import withCleanup from "../../with-cleanup.mjs";

export default async function listTables(config, database, deps = {}) {
  if (!/^[A-Za-z0-9_$]+$/.test(database)) throw new Error(`Unsafe database name: ${database}`);
  const connection = await db(config, deps);
  return withCleanup(
    async () => {
      const [rows] = await connection.query(`SHOW TABLES FROM \`${database}\``);
      return rows.map((row) => Object.values(row)[0]);
    },
    () => connection.end(),
    "Table listing and connection cleanup failed",
  );
}
