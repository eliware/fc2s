import validateMysqlCredentials from "./mysql-credentials.mjs";

export default function validateConfig(values) {
  if (!["mysql", "sqlite"].includes(values.driver)) {
    throw new Error("Unsupported database driver. Set DB_DRIVER to mysql or sqlite.");
  }

  if (values.driver === "mysql") {
    validateMysqlCredentials(values);
    if (!Number.isInteger(values.port) || values.port < 1 || values.port > 65535) {
      throw new Error("Invalid MYSQL_PORT. Use an integer from 1 to 65535.");
    }
  }
  if (values.prefix !== undefined && !/^[A-Za-z0-9_$]+$/.test(values.prefix)) {
    throw new Error("Invalid NASR_PREFIX. Use letters, digits, underscores, or dollar signs.");
  }
  return values;
}
