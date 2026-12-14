import validateIdentifier from "../../src/schema/validate-identifier.mjs";

test("validateIdentifier returns safe names and rejects unsafe names", () => {
  expect(validateIdentifier("AIRPORT")).toBe("AIRPORT");
  expect(() => validateIdentifier("bad-name")).toThrow("Unsafe identifier");
});

test.each(["1AIRPORT", "$AIRPORT", "AIRPORT$DATA"])(
  "validateIdentifier accepts supported MySQL names such as %s",
  (name) => {
    expect(validateIdentifier(name)).toBe(name);
  },
);
