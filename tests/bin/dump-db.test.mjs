import {
  fileExists,
  fileInfo,
  getFile,
  makeDirectory,
  mockEffects,
  putFile,
  removeTree,
} from "../../test-fixtures/mock-effects.mjs";
import path from "node:path";

await mockEffects();
const dumpDatabase = (await import("../../src/bin/dump-db.mjs")).default;
const { runDump } = await import("../../bin/dump_db.mjs");

test("dumpDatabase rejects a missing or unsafe name", async () => {
  await expect(dumpDatabase("")).rejects.toThrow("Usage: node bin/dump_db.mjs <db_name>");
  await expect(dumpDatabase("bad-name")).rejects.toThrow("Usage: node bin/dump_db.mjs <db_name>");
});

test("dump_db launcher reports usage when the database name is missing", async () => {
  const originalExitCode = process.exitCode;
  const errors = [];
  try {
    await expect(
      runDump(undefined, { error: (message) => errors.push(message) }),
    ).resolves.toBeUndefined();
    expect(errors[0]).toContain("Usage: node bin/dump_db.mjs <db_name>");
    expect(process.exitCode).toBe(1);
  } finally {
    process.exitCode = originalExitCode;
  }
});

test("dumpDatabase enumerates, dumps, archives, and cleans up", async () => {
  const calls = [];
  const exportDir = makeDirectory("dump-db-exports");
  const resolvedExportDir = path.resolve(exportDir);
  const config = { exportDir };
  const original = path.join(resolvedExportDir, "NASR", "keep.txt");
  putFile(original, "keep");
  const work = path.join(resolvedExportDir, ".fc2s-dump-test");
  const staging = path.join(work, "NASR");
  const result = await dumpDatabase("NASR", {
    config: (options) => {
      expect(options).toEqual({ driver: "mysql" });
      return config;
    },
    mkdtemp: async (prefix) => {
      expect(prefix).toBe(path.join(resolvedExportDir, ".fc2s-dump-"));
      return work;
    },
    mkdir: async (...args) => calls.push(["mkdir", ...args]),
    rm: async (...args) => calls.push(["rm", ...args]),
    listTables: async (receivedConfig, database) => {
      calls.push(["listTables", receivedConfig, database]);
      return ["APT", "NAV"];
    },
    dumpTable: async (...args) => calls.push(["dumpTable", ...args]),
    tarGz: async (...args) => {
      calls.push(["tarGz", ...args]);
      putFile(args[0], "archive contents");
    },
    stat: async (file) => ({ size: file.endsWith("NASR.sql.tar.gz") ? 10 : 0 }),
  });
  expect(result).toBe(path.join(resolvedExportDir, "NASR.sql.tar.gz"));
  expect(calls).toEqual([
    ["mkdir", exportDir, { recursive: true }],
    ["mkdir", staging],
    ["listTables", config, "NASR"],
    ...["APT", "NAV"].map((name) => [
      "dumpTable",
      config,
      "NASR",
      name,
      path.join(staging, name + ".sql"),
    ]),
    ["tarGz", expect.stringContaining("NASR.sql.tar.gz"), staging],
    ["rm", work, { recursive: true, force: true }],
  ]);
  expect(getFile(original, "utf8")).toBe("keep");
  expect(getFile(result, "utf8")).toBe("archive contents");
  removeTree(exportDir);
});

test("dumpDatabase rejects unsafe table names and removes the staging directory", async () => {
  const removed = [];
  await expect(
    dumpDatabase("NASR", {
      config: () => ({ exportDir: path.resolve("/workspace/exports") }),
      mkdtemp: async () => "/workspace/unique",
      mkdir: async () => {},
      rm: async (target) => removed.push(target),
      listTables: async () => ["bad-name"],
    }),
  ).rejects.toThrow("Unsafe table name: bad-name");
  expect(removed).toEqual(["/workspace/unique"]);
});

test("dumpDatabase rejects empty archives and removes staging", async () => {
  const removed = [];
  const exportDir = makeDirectory("dump-db-empty");
  await expect(
    dumpDatabase("NASR", {
      config: () => ({ exportDir }),
      mkdtemp: async () => "/workspace/unique",
      mkdir: async () => {},
      rm: async (target) => removed.push(target),
      listTables: async () => [],
      tarGz: async () => {},
      stat: async () => ({ size: 0 }),
    }),
  ).rejects.toThrow("Empty archive");
  expect(removed).toEqual(["/workspace/unique"]);
  removeTree(exportDir);
});

test("dumpDatabase preserves an existing archive when tar fails", async () => {
  const exportDir = makeDirectory("dump-db-preserve");
  const archive = path.join(exportDir, "NASR.sql.tar.gz");
  putFile(archive, "previous valid archive");
  await expect(
    dumpDatabase("NASR", {
      config: () => ({ exportDir }),
      mkdtemp: async () => "/workspace/unique",
      mkdir: async () => {},
      rm: async () => {},
      listTables: async () => [],
      tarGz: async (temporary) => {
        putFile(temporary, "partial archive");
        throw new Error("tar failed");
      },
    }),
  ).rejects.toThrow("tar failed");
  expect(getFile(archive, "utf8")).toBe("previous valid archive");
  expect(fileInfo(exportDir).isDirectory()).toBe(true);
  removeTree(exportDir);
});

test("dumpDatabase preserves the dump error when staging cleanup fails", async () => {
  const dumpError = new Error("table dump failed");
  let failure;
  try {
    await dumpDatabase("NASR", {
      config: () => ({ exportDir: "/workspace/exports" }),
      mkdtemp: async () => "/workspace/unique",
      mkdir: async () => {},
      rm: async () => {
        throw new Error("staging cleanup failed");
      },
      listTables: async () => ["APT"],
      dumpTable: async () => {
        throw dumpError;
      },
    });
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(AggregateError);
  expect(failure.errors[0]).toBe(dumpError);
  expect(failure.errors[1].message).toBe("staging cleanup failed");
  expect(failure.cause).toBe(dumpError);
});

test("dumpDatabase reports staging cleanup failure after a successful dump", async () => {
  await expect(
    dumpDatabase("NASR", {
      config: () => ({ exportDir: "/workspace/exports" }),
      mkdtemp: async () => "/workspace/unique",
      mkdir: async () => {},
      rm: async () => {
        throw new Error("staging cleanup failed");
      },
      listTables: async () => [],
      atomicArchive: async () => {},
    }),
  ).rejects.toThrow("staging cleanup failed");
});

test("preserves a same-name directory when staging fails", async () => {
  const exportDir = makeDirectory("dump-isolated");
  const original = path.join(exportDir, "NASR", "keep.txt");
  putFile(original, "keep");
  let stage;
  await expect(
    dumpDatabase("NASR", {
      config: () => ({ exportDir }),
      listTables: async () => ["APT"],
      dumpTable: async (c, db, table, file) => {
        stage = path.dirname(file);
        throw new Error("failed");
      },
    }),
  ).rejects.toThrow("failed");
  expect(fileExists(stage)).toBe(false);
  expect(getFile(original, "utf8")).toBe("keep");
  removeTree(exportDir);
});
