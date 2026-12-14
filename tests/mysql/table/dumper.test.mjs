import { EventEmitter } from "node:events";
import {
  getFile,
  fileInfo,
  makeDirectory,
  mockEffects,
  putFile,
  fileExists,
  removeTree,
} from "../../../test-fixtures/mock-effects.mjs";

await mockEffects();
const dumpTable = (await import("../../../src/mysql/table/dumper.mjs")).default;
const { dumpTable: dumpThroughFacade } = await import("../../../src/mysql.mjs");

function child({ output = "", error = "", code = 0 } = {}) {
  const p = new EventEmitter();
  p.stdin = { end: (input) => (p.input = input) };
  p.stdout = new EventEmitter();
  p.stderr = new EventEmitter();
  p.kill = () => {
    p.emit("close", 1);
    return true;
  };
  queueMicrotask(() => {
    if (output) p.stdout.emit("data", output);
    if (error) p.stderr.emit("data", error);
    p.emit("close", code);
  });
  return p;
}

test("dumpTable uses injected process and pipeline", async () => {
  const calls = [];
  const stream = {};
  const spawn = (command, args, options) => {
    const process = child({ output: "SQL" });
    calls.push({ command, args, options, process });
    return process;
  };
  const pipeline = async (input, output) => {
    expect(input).toBeDefined();
    expect(output).toBe(stream);
  };
  await dumpTable(
    { host: "h", port: 3306, user: "u", password: "p", sslCa: "/ca.pem" },
    "db",
    "table",
    "x.sql",
    {
      spawn,
      pipeline,
      createWriteStream: () => stream,
    },
  );
  expect(calls[0].args[0]).toContain("--defaults-file=");
  expect(calls[0].args[0]).toContain("fc2s-mariadb-");
  expect(calls[0].args).not.toContain("p");
  expect(calls[0].process.input).toBeUndefined();
  expect(calls[0].args).toContain("table");
  expect(calls[0].args).toContain("--ssl-verify-server-cert");
  expect(calls[0].args).toContain("/ca.pem");
  expect(fileExists(calls[0].args[0].slice("--defaults-file=".length))).toBe(false);
});

test("mysql facade delegates table dumping", async () => {
  let command;
  await dumpThroughFacade({ host: "h", port: 3306, user: "u", password: "p" }, "db", "t", "x", {
    spawn: (name) => {
      command = name;
      return child();
    },
    pipeline: async () => {},
    createWriteStream: () => ({}),
  });
  expect(command).toBe("mariadb-dump");
});

test("dumpTable keeps TLS optional when no CA is configured", async () => {
  let args;
  await dumpTable({ host: "h", port: 3306, user: "u", password: "p" }, "db", "table", "x.sql", {
    spawn: (command, receivedArgs) => {
      args = receivedArgs;
      return child();
    },
    pipeline: async () => {},
    createWriteStream: () => ({}),
  });
  expect(args).not.toContain("--ssl-verify-server-cert");
});

test("dumpTable reports injected command failure", async () => {
  await expect(
    dumpTable(
      { host: "h", port: 3306, user: "u", password: "p", sslCa: "/ca.pem" },
      "db",
      "t",
      "x",
      {
        spawn: () => child({ error: "dump failed", code: 3 }),
        pipeline: async () => {},
        createWriteStream: () => ({}),
      },
    ),
  ).rejects.toThrow("dump failed");
});

test("dumpTable preserves the dump error when credentials cleanup fails", async () => {
  let failure;
  try {
    await dumpTable({ host: "h", port: 3306, user: "u", password: "p" }, "db", "t", "x", {
      tmpdir: "/tmp",
      mkdtemp: async () => "/tmp/fc2s-mariadb-test",
      writeFile: async () => {},
      spawn: () => child({ code: 3 }),
      pipeline: async () => {},
      createWriteStream: () => ({}),
      unlink: async () => {},
      rm: async () => {
        throw new Error("credentials cleanup failed");
      },
    });
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(AggregateError);
  expect(failure.errors.map((error) => error.message)).toEqual([
    "mariadb-dump failed: 3",
    "credentials cleanup failed",
  ]);
  expect(failure.cause.message).toBe("mariadb-dump failed: 3");
});

test("dumpTable reports credentials cleanup failure after a successful dump", async () => {
  await expect(
    dumpTable({ host: "h", port: 3306, user: "u", password: "p" }, "db", "t", "x", {
      tmpdir: "/tmp",
      mkdtemp: async () => "/tmp/fc2s-mariadb-test",
      writeFile: async () => {},
      spawn: () => child(),
      pipeline: async () => {},
      createWriteStream: () => ({}),
      rm: async () => {
        throw new Error("credentials cleanup failed");
      },
    }),
  ).rejects.toThrow("credentials cleanup failed");
});

test("dumpTable kills the child and removes partial output when writing fails", async () => {
  const root = makeDirectory("mysql-write-failure");
  const file = `${root}/partial.sql`;
  putFile(file, "partial");
  let killed = false;
  const spawn = () => {
    const process = child();
    process.kill = () => {
      killed = true;
      process.emit("close", 1);
      return true;
    };
    return process;
  };
  await expect(
    dumpTable({ host: "h", port: 3306, user: "u", password: "p" }, "db", "t", file, {
      spawn,
      pipeline: async () => {
        throw new Error("disk full");
      },
      createWriteStream: () => ({}),
    }),
  ).rejects.toThrow("disk full");
  expect(killed).toBe(true);
  expect(fileExists(file)).toBe(false);
  removeTree(root);
});

test("dumpTable preserves process failure details when writing fails", async () => {
  const root = makeDirectory("mysql-process-and-write-failure");
  const file = `${root}/partial.sql`;
  let failure;
  try {
    await dumpTable({ host: "h", port: 3306, user: "u", password: "p" }, "db", "t", file, {
      spawn: () => child({ error: "dump failed", code: 3 }),
      pipeline: async () => {
        throw new Error("disk full");
      },
      createWriteStream: () => ({}),
    });
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(AggregateError);
  expect(failure.errors.map((error) => error.message)).toEqual(
    expect.arrayContaining(["disk full", "dump failed"]),
  );
  expect(fileExists(file)).toBe(false);
  removeTree(root);
});

test("dumpTable handles a process spawn error and removes partial output", async () => {
  const root = makeDirectory("mysql-spawn-failure");
  const file = `${root}/partial.sql`;
  putFile(file, "partial");
  const failedProcess = new EventEmitter();
  failedProcess.stdin = { end: () => {} };
  failedProcess.stdout = new EventEmitter();
  failedProcess.stderr = new EventEmitter();
  failedProcess.kill = () => true;
  const spawn = () => {
    queueMicrotask(() => {
      failedProcess.emit("error", new Error("spawn failed"));
      failedProcess.emit("close", -2);
    });
    return failedProcess;
  };
  await expect(
    dumpTable({ host: "h", port: 3306, user: "u", password: "p" }, "db", "t", file, {
      spawn,
      pipeline: async () => {},
      createWriteStream: () => ({}),
    }),
  ).rejects.toThrow("spawn failed");
  expect(fileExists(file)).toBe(false);
  removeTree(root);
});

test("dumpTable writes and removes an option file for the password", async () => {
  let args;
  await dumpTable(
    { host: "h", port: 3306, user: "u", password: 'p\\a"ss' },
    "db",
    "table",
    "x.sql",
    {
      spawn: (command, receivedArgs) => {
        args = receivedArgs;
        const credentialsFile = receivedArgs[0].slice("--defaults-file=".length);
        expect(getFile(credentialsFile, "utf8")).toBe('[client]\npassword="p\\\\a\\"ss"\n');
        expect(fileInfo(credentialsFile).mode & 0o777).toBe(0o600);
        const process = child();
        return process;
      },
      pipeline: async () => {},
      createWriteStream: () => ({}),
    },
  );
  const credentialsFile = args[0].slice("--defaults-file=".length);
  expect(fileExists(credentialsFile)).toBe(false);
});

test("dumpTable uses fallback error when stderr is empty", async () => {
  await expect(
    dumpTable({ host: "h", port: 3306, user: "u", password: "p" }, "db", "t", "x", {
      spawn: () => child({ code: 3 }),
      pipeline: async () => {},
      createWriteStream: () => ({}),
    }),
  ).rejects.toThrow("mariadb-dump failed: 3");
});

test("dumpTable uses default pipeline and write stream", async () => {
  const { PassThrough } = await import("node:stream");
  const root = makeDirectory("mysql");
  const file = `${root}/dump.sql`;
  const output = new PassThrough();
  const spawn = () => {
    const p = child();
    p.stdout = output;
    queueMicrotask(() => {
      output.end("SQL");
      p.emit("close", 0);
    });
    return p;
  };
  await dumpTable(
    { host: "h", port: 3306, user: "u", password: "p", sslCa: "/ca.pem" },
    "db",
    "t",
    file,
    { spawn },
  );
  expect(getFile(file, "utf8")).toBe("SQL");
  removeTree(root);
});

test("dumpTable selects default process dependencies", async () => {
  await expect(
    dumpTable(
      { host: "h", port: 1, user: "u", password: "p" },
      "db",
      "t",
      "/workspace/default-dump.sql",
    ),
  ).resolves.toBeUndefined();
});
