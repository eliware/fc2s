import loadDotenv from "./config/dotenv-loader.mjs";
import loadEnvironment from "./config/environment.mjs";
import validateConfig from "./config/validator.mjs";

export default function config(overrides = {}) {
  const env = { ...loadDotenv(), ...loadEnvironment() };
  const values = {
    driver: env.DB_DRIVER || "mysql",
    host: env.MYSQL_HOST,
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
    port: Number(env.MYSQL_PORT || 3306),
    sslCa: env.MYSQL_TLS_CA_FILE,
    prefix: env.NASR_PREFIX || "NASR_",
    exportDir: env.EXPORT_DIR || "./exports",
    ...overrides,
  };

  return validateConfig(values);
}
