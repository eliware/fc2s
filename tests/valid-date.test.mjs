import validDate from "../src/valid-date.mjs";

test.each([null, "bad", "2025-13-01", "2025-02-29", "2026-04-31"])("rejects %s", (date) => {
  expect(validDate(date)).toBe(false);
});
test("accepts leap days", () => expect(validDate("2024-02-29")).toBe(true));
