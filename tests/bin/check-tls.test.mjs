import { jest } from "@jest/globals";
import { mockEffects } from "../../test-fixtures/mock-effects.mjs";
await mockEffects();
const { default: checkTls } = await import("../../src/bin/check-tls.mjs");
const settings = { host: "localhost", sslCa: "trusted" };
function fixture() {
  const connection = {
    query: jest.fn(async () => [[{ value: "verified-tls-import" }]]),
    end: jest.fn(),
  };
  const deps = {
    lookup: async () => [{ address: "127.0.0.1" }],
    mkdtemp: async () => "/tmp/mock",
    writeFile: jest.fn(),
    rm: jest.fn(),
    db: jest.fn(async (options) => {
      if (options !== settings) throw new Error("TLS verification failed");
      return connection;
    }),
    dumpTable: jest.fn(),
  };
  return { deps, connection };
}

test("requires a CA and local IPv4 before creating files", async () => {
  const { deps } = fixture();
  await expect(checkTls({}, deps)).rejects.toThrow("MYSQL_TLS_CA_FILE");
  for (const addresses of [["::1"], ["127.0.0.1", "192.0.2.1"]]) {
    deps.lookup = async () => addresses.map((address) => ({ address }));
    await expect(checkTls(settings, deps)).rejects.toThrow("MYSQL_HOST");
  }
  expect(deps.db).not.toHaveBeenCalled();
});

test("closes unexpected connections and removes temporary files", async () => {
  const { deps, connection } = fixture();
  deps.db.mockResolvedValueOnce(connection);
  await expect(checkTls(settings, deps)).rejects.toThrow("accepted an invalid");
  expect(connection.end).toHaveBeenCalledTimes(1);
  expect(deps.rm).toHaveBeenCalledTimes(1);
});

test.each([true, false])(
  "removes the temporary database after a dump with failure %s",
  async (fail) => {
    const { deps, connection } = fixture();
    if (fail) deps.dumpTable.mockRejectedValueOnce(new Error("dump failed"));
    const result = checkTls(settings, deps);
    if (fail) await expect(result).rejects.toThrow("dump failed");
    else await expect(result).resolves.toBeUndefined();
    expect(deps.db.mock.calls.map(([options]) => options)).toEqual([
      { ...settings, sslCa: "/tmp/mock/invalid-ca.pem" },
      { ...settings, host: "127.0.0.1" },
      settings,
    ]);
    const database = deps.dumpTable.mock.calls[0][1];
    expect(connection.query).toHaveBeenCalledWith("CREATE DATABASE `" + database + "`");
    expect(connection.query).toHaveBeenLastCalledWith("DROP DATABASE IF EXISTS `" + database + "`");
    expect(connection.end).toHaveBeenCalledTimes(1);
    expect(deps.rm).toHaveBeenCalledTimes(1);
  },
);
