import mysql from "mysql2/promise";
import { createReadStream, readFileSync } from "node:fs";

export default function db(config, deps = {}) {
  const client = deps.mysql ?? mysql;
  const streamFactory = deps.createReadStream ?? createReadStream;
  const readFile = deps.readFileSync ?? readFileSync;
  let ca;
  if (config.sslCa) {
    try {
      ca = readFile(config.sslCa);
    } catch {
      throw new Error("Cannot read MYSQL_TLS_CA_FILE.");
    }
  }
  return client.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    ...(config.sslCa
      ? {
          ssl: {
            ca,
            rejectUnauthorized: true,
            verifyIdentity: true,
          },
        }
      : {}),
    multipleStatements: true,
    infileStreamFactory: (file) => streamFactory(file),
  });
}
