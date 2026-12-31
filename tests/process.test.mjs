import { jest } from "@jest/globals";
import path from "node:path";
import {
  fileExists,
  fileInfo,
  getFile,
  makeDirectory,
  mockEffects,
  putFile,
  removeTree,
} from "../test-fixtures/mock-effects.mjs";

await mockEffects();
const processDate = (await import("../src/process.mjs")).default;

const cfg = (exportDir) => ({
  driver: "mysql",
  host: "h",
  user: "u",
  password: "p",
  port: 3306,
  prefix: "P_",
  exportDir,
});

test("processDate orchestrates and cleans successful work", async () => {
  const root = makeDirectory("fc2s-process-");
  const removed = [];
  const rows = [];
  const connection = {
    query: async (sql) => {
      if (sql.startsWith("DROP DATABASE IF EXISTS `P_2025_01_02`")) rows.length = 0;
      if (sql === "CREATE") rows.push("record");
    },
    end: async () => {},
  };
  const dependencies = {
    config: () => cfg(root),
    tempDir: async () => "/tmp/work",
    mkdir: async () => {},
    download: async () => {},
    extract: async () => {},
    schema: async () => [{ table: "T", sql: "CREATE" }],
    db: async () => connection,
    dumpTable: async () => {},
    tarGz: async (output) => putFile(output, "archive bytes"),
    stat: async () => ({ size: 1 }),
    rm: async (target) => removed.push(target),
  };
  await expect(processDate("2025-01-02", {}, dependencies)).resolves.toBe(
    path.join(root, "P_2025_01_02.sql.tar.gz"),
  );
  expect(removed).toHaveLength(3);
  expect(rows).toEqual(["record"]);
  await processDate("2025-01-02", {}, dependencies);
  expect(rows).toEqual(["record"]);
  removeTree(root);
});

test("processDate selects SQLite import, archives it, and removes staging", async () => {
  const root = makeDirectory("process-sqlite");
  const exportDir = path.join(root, "exports");
  const input = path.join(root, "TEST.csv");
  const imported = [];
  const compressed = [];
  const dependencies = {
    config: () => ({ driver: "sqlite", prefix: "P_", exportDir }),
    tempDir: async () => makeDirectory("process-sqlite-work"),
    download: async () => {},
    extract: async () => {},
    schema: async () => [{ table: "TEST", csv: input, columns: [] }],
    importSqlite: async (file, tables) => {
      imported.push({ file, tables });
      putFile(file, "SQLite database");
    },
    gzipFile: async (inputFile, output) => {
      compressed.push({ inputFile, output });
      putFile(output, getFile(inputFile));
    },
    stat: async (file) => fileInfo(file),
  };

  const archive = await processDate("2025-01-02", {}, dependencies);
  expect(archive).toBe(path.join(exportDir, "P_2025_01_02.sqlite.gz"));
  expect(imported).toEqual([
    {
      file: path.join(exportDir, "P_2025_01_02", "P_2025_01_02.sqlite"),
      tables: [{ table: "TEST", csv: input, columns: [] }],
    },
  ]);
  expect(compressed).toEqual([
    expect.objectContaining({
      inputFile: path.join(exportDir, "P_2025_01_02", "P_2025_01_02.sqlite"),
    }),
  ]);
  expect(path.basename(compressed[0].output)).toBe(path.basename(archive));
  expect(path.dirname(path.dirname(compressed[0].output))).toBe(exportDir);
  expect(getFile(archive, "utf8")).toBe("SQLite database");
  expect(fileExists(path.join(exportDir, "P_2025_01_02"))).toBe(false);
  await processDate("2025-01-02", {}, dependencies);
  expect(getFile(archive, "utf8")).toBe("SQLite database");
  removeTree(root);
});

test("processDate verbose config logs omit the database host and username", async () => {
  const root = makeDirectory("process-private-config");
  const oldVerbose = process.env.FC2S_VERBOSE;
  const error = jest.spyOn(console, "error").mockImplementation(() => {});
  process.env.FC2S_VERBOSE = "1";
  const dependencies = {
    config: () => ({
      driver: "sqlite",
      host: "private-db.example",
      user: "private-user",
      prefix: "P_",
      exportDir: root,
    }),
    tempDir: async () => makeDirectory("process-private-work"),
    mkdir: async () => {},
    rm: async () => {},
    download: async () => {},
    extract: async () => {},
    schema: async () => [],
    importSqlite: async (file) => putFile(file, "database"),
    gzipFile: async (input, output) => putFile(output, getFile(input)),
    stat: async (file) => fileInfo(file),
  };
  try {
    await processDate("2025-01-02", {}, dependencies);
    const output = error.mock.calls.flat().join(" ");
    expect(output).not.toContain("private-db.example");
    expect(output).not.toContain("private-user");
  } finally {
    if (oldVerbose === undefined) delete process.env.FC2S_VERBOSE;
    else process.env.FC2S_VERBOSE = oldVerbose;
    error.mockRestore();
    removeTree(root);
  }
});

test("processDate applies default overrides with injected dependencies", async () => {
  const root = makeDirectory("fc2s-process-");
  let size = 1;
  const removed = [];
  const dependencies = {
    config: () => cfg(root),
    tempDir: async () => "/tmp/work",
    mkdir: async () => {},
    download: async () => {},
    extract: async () => {},
    schema: async () => [],
    db: async () => ({ query: async () => {}, end: async () => {} }),
    dumpTable: async () => {},
    tarGz: async (output) => putFile(output, "archive bytes"),
    stat: async () => ({ size }),
    rm: async (target) => removed.push(target),
  };
  await expect(processDate("2025-01-02", undefined, dependencies)).resolves.toBe(
    path.join(root, "P_2025_01_02.sql.tar.gz"),
  );
  size = 0;
  removed.length = 0;
  await expect(processDate("2025-01-02", undefined, dependencies)).rejects.toThrow("Empty archive");
  expect(removed).toEqual([path.join(root, "P_2025_01_02"), "/tmp/work"]);
  removeTree(root);
});

test("processDate preserves an existing MySQL archive when tar fails", async () => {
  const root = makeDirectory("process-mysql-preserve");
  const archive = path.join(root, "P_2025_01_02.sql.tar.gz");
  putFile(archive, "previous valid archive");
  const dependencies = {
    config: () => cfg(root),
    tempDir: async () => makeDirectory("process-mysql-work"),
    download: async () => {},
    extract: async () => {},
    schema: async () => [{ table: "T", sql: "CREATE" }],
    db: async () => ({ query: async () => {}, end: async () => {} }),
    dumpTable: async () => {},
    tarGz: async (temporary) => {
      putFile(temporary, "partial archive");
      throw new Error("tar failed");
    },
  };
  await expect(processDate("2025-01-02", {}, dependencies)).rejects.toThrow("tar failed");
  expect(getFile(archive, "utf8")).toBe("previous valid archive");
  removeTree(root);
});

test("processDate preserves an existing SQLite archive when gzip fails", async () => {
  const root = makeDirectory("process-sqlite-preserve");
  const archive = path.join(root, "P_2025_01_02.sqlite.gz");
  putFile(archive, "previous valid archive");
  const dependencies = {
    config: () => ({ driver: "sqlite", prefix: "P_", exportDir: root }),
    tempDir: async () => makeDirectory("process-sqlite-work"),
    download: async () => {},
    extract: async () => {},
    schema: async () => [],
    importSqlite: async (file) => putFile(file, "sqlite database"),
    gzipFile: async (_input, temporary) => {
      putFile(temporary, "partial archive");
      throw new Error("gzip failed");
    },
  };
  await expect(processDate("2025-01-02", {}, dependencies)).rejects.toThrow("gzip failed");
  expect(getFile(archive, "utf8")).toBe("previous valid archive");
  removeTree(root);
});

test("processDate ends connection and cleans work when SQL fails", async () => {
  const root = makeDirectory("fc2s-process-");
  const removed = [];
  let ended = false;
  const dependencies = {
    config: () => cfg(root),
    tempDir: async () => "/tmp/work",
    mkdir: async () => {},
    download: async () => {},
    extract: async () => {},
    schema: async () => [{ table: "T", sql: "BAD" }],
    db: async () => ({
      query: async () => {
        throw new Error("SQL failed");
      },
      end: async () => {
        ended = true;
      },
    }),
    rm: async (target) => removed.push(target),
  };
  await expect(processDate("2025-01-02", {}, dependencies)).rejects.toThrow("SQL failed");
  expect(ended).toBe(true);
  expect(removed).toEqual([path.join(root, "P_2025_01_02"), "/tmp/work"]);
  removeTree(root);
});

test("processDate preserves SQL errors when connection cleanup fails", async () => {
  const root = makeDirectory("fc2s-process-cleanup-failure");
  const dependencies = {
    config: () => cfg(root),
    tempDir: async () => "/tmp/work",
    mkdir: async () => {},
    download: async () => {},
    extract: async () => {},
    schema: async () => [{ table: "T", sql: "BAD" }],
    db: async () => ({
      query: async () => {
        throw new Error("SQL failed");
      },
      end: async () => {
        throw new Error("connection cleanup failed");
      },
    }),
    rm: async () => {},
  };
  let failure;
  try {
    await processDate("2025-01-02", {}, dependencies);
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(AggregateError);
  expect(failure.errors.map((error) => error.message)).toEqual([
    "SQL failed",
    "connection cleanup failed",
  ]);
  expect(failure.cause.message).toBe("SQL failed");
  removeTree(root);
});

test("processDate rejects invalid dates before loading configuration", async () => {
  let configCalls = 0;
  const config = () => {
    configCalls += 1;
    return cfg("/workspace/exports");
  };
  await expect(processDate("2025-02-30", {}, { config })).rejects.toThrow("Invalid date");
  expect(configCalls).toBe(0);
  await expect(processDate("2025-02-30")).rejects.toThrow("Invalid date");
});
