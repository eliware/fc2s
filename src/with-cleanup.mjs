export default async function withCleanup(operation, cleanup, message) {
  let result;
  let operationError;
  try {
    result = await operation();
  } catch (error) {
    operationError = error;
  }

  let cleanupError;
  try {
    await cleanup();
  } catch (error) {
    cleanupError = error;
  }

  if (operationError && cleanupError) {
    throw new AggregateError([operationError, cleanupError], message, { cause: operationError });
  }
  if (operationError) throw operationError;
  if (cleanupError) throw cleanupError;
  return result;
}
