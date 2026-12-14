import withCleanup from "../src/with-cleanup.mjs";

test("withCleanup returns the operation result after cleanup", async () => {
  await expect(
    withCleanup(
      async () => "result",
      async () => {},
      "failed",
    ),
  ).resolves.toBe("result");
});

test("withCleanup preserves an operation error when cleanup succeeds", async () => {
  const operationError = new Error("operation failed");
  await expect(
    withCleanup(
      async () => {
        throw operationError;
      },
      async () => {},
      "failed",
    ),
  ).rejects.toBe(operationError);
});

test("withCleanup preserves a falsy operation error", async () => {
  await expect(
    withCleanup(
      async () => {
        throw undefined;
      },
      async () => {},
      "failed",
    ),
  ).rejects.toBeUndefined();
});

test("withCleanup reports a cleanup error after a successful operation", async () => {
  await expect(
    withCleanup(
      async () => {},
      async () => {
        throw new Error("cleanup failed");
      },
      "failed",
    ),
  ).rejects.toThrow("cleanup failed");
});

test("withCleanup reports a falsy cleanup error", async () => {
  await expect(
    withCleanup(
      async () => {},
      async () => {
        throw null;
      },
      "failed",
    ),
  ).rejects.toBeNull();
});

test("withCleanup preserves operation and cleanup errors", async () => {
  const operationError = new Error("operation failed");
  const cleanupError = new Error("cleanup failed");
  let failure;
  try {
    await withCleanup(
      async () => {
        throw operationError;
      },
      async () => {
        throw cleanupError;
      },
      "operation and cleanup failed",
    );
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(AggregateError);
  expect(failure.errors).toEqual([operationError, cleanupError]);
  expect(failure.message).toBe("operation and cleanup failed");
  expect(failure.cause).toBe(operationError);
});

test("withCleanup aggregates falsy operation and cleanup errors", async () => {
  let failure;
  try {
    await withCleanup(
      async () => {
        throw false;
      },
      async () => {
        throw 0;
      },
      "operation and cleanup failed",
    );
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(AggregateError);
  expect(failure.errors).toEqual([false, 0]);
  expect(failure.cause).toBe(false);
});
