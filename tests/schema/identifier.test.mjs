import { mockEffects } from "../../test-fixtures/mock-effects.mjs";

await mockEffects();
const identifier = (await import("../../src/schema/identifier.mjs")).default;

test("identifier quotes safe names", () => {
  expect(identifier("AIRPORT")).toBe("`AIRPORT`");
});
