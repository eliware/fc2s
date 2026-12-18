export default function validateMysqlCredentials(values) {
  for (const key of ["host", "user", "password"]) {
    if (values[key] === undefined) {
      const envKey = key === "host" ? "HOST" : key === "user" ? "USER" : "PASSWORD";
      throw new Error(`Missing MYSQL_${envKey}`);
    }
  }
}
