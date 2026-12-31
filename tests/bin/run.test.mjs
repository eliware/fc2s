import { EventEmitter } from "node:events";
import { jest } from "@jest/globals";

import run from "../../src/bin/run.mjs";

const logger = { debug: jest.fn(), warn: jest.fn(), error: jest.fn() };

test("removes the default process listeners", async () => {
  const count = process.listenerCount("SIGINT");
  await run(async () => {});
  expect(process.listenerCount("SIGINT")).toBe(count);
});

afterEach(() => jest.restoreAllMocks());

test("releases listeners after normal completion", async () => {
  const proc = new EventEmitter();
  await run(
    () => {
      expect(proc.listenerCount("SIGINT")).toBe(1);
    },
    proc,
    logger,
  );
  expect(proc.eventNames()).toEqual([]);
  expect(proc.exitCode).toBeUndefined();
});

test("allows cleanup to finish after repeated signals", async () => {
  const proc = new EventEmitter();

  let finished = false;
  await run(
    async () => {
      proc.emit("SIGINT");
      proc.emit("SIGTERM");
      await Promise.resolve();
      finished = true;
    },
    proc,
    logger,
  );
  expect(finished).toBe(true);
  expect(proc.exitCode).toBe(1);
  expect(proc.eventNames()).toEqual([]);
});

test("reports process errors and returns failure", async () => {
  const proc = new EventEmitter();
  const error = logger.error;
  await run(() => proc.emit("unhandledRejection", new Error("private")), proc, logger);
  expect(error).toHaveBeenCalled();
  expect(proc.exitCode).toBe(1);
});

test.each([new Error("failed"), "failed"])("reports command failures", async (failure) => {
  const proc = new EventEmitter();
  const error = jest.spyOn(console, "error").mockImplementation(() => {});
  await run(
    () => {
      throw failure;
    },
    proc,
    logger,
  );
  expect(error).toHaveBeenCalledWith("failed");
  expect(proc.exitCode).toBe(1);
  expect(proc.eventNames()).toEqual([]);
});
