import { mockEffects } from "../../test-fixtures/mock-effects.mjs";

await mockEffects();
const validateMysqlCredentials = (await import("../../src/config/mysql-credentials.mjs")).default;

test.each([
  ["host", "HOST"],
  ["user", "USER"],
  ["password", "PASSWORD"],
])("credential validation requires %s", (key, envKey) => {
  expect(() =>
    validateMysqlCredentials({ host: "h", user: "u", password: "p", [key]: undefined }),
  ).toThrow(`Missing MYSQL_${envKey}`);
});

test("credential validation accepts complete settings", () => {
  expect(() => validateMysqlCredentials({ host: "h", user: "u", password: "p" })).not.toThrow();
});

test("rejects blank hosts and users but allows an empty password", () => {
  const values = { host: "localhost", user: "test", password: "" };
  expect(() => validateMysqlCredentials(values)).not.toThrow();
  expect(() => validateMysqlCredentials({ ...values, host: " " })).toThrow("Missing MYSQL_HOST");
  expect(() => validateMysqlCredentials({ ...values, user: "" })).toThrow("Missing MYSQL_USER");
});
