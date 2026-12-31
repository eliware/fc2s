import { mockEffects } from "../../test-fixtures/mock-effects.mjs";

await mockEffects();
const validateConfig = (await import("../../src/config/validator.mjs")).default;

test("validator accepts supported drivers and returns the settings", () => {
  const sqlite = { driver: "sqlite" };
  const mysql = { driver: "mysql", host: "h", user: "u", password: "p", port: 3306 };
  expect(validateConfig(sqlite)).toBe(sqlite);
  expect(validateConfig(mysql)).toBe(mysql);
});

test("validator rejects unsupported drivers", () => {
  expect(() => validateConfig({ driver: "postgres" })).toThrow(
    /^Unsupported database driver\. Set DB_DRIVER to mysql or sqlite\.$/,
  );
});

test.each([Number.NaN, 0, 65536])("validator rejects invalid MySQL port %s", (port) => {
  expect(() =>
    validateConfig({ driver: "mysql", host: "h", user: "u", password: "p", port }),
  ).toThrow("Invalid MYSQL_PORT. Use an integer from 1 to 65535.");
});

test("rejects unsafe prefixes without printing the value", () => {
  expect(() => validateConfig({ driver: "sqlite", prefix: "private/path" })).toThrow(
    /^Invalid NASR_PREFIX\. Use letters, digits, underscores, or dollar signs\.$/,
  );
  expect(validateConfig({ driver: "sqlite", prefix: "NASR_" }).prefix).toBe("NASR_");
});
