import { registerHandlers } from "@eliware/common/errors";
import { registerSignals } from "@eliware/common/signals";
import { log, redactText } from "@eliware/common/log";

export default async function run(command, processObj = process, logger = log) {
  const handlers = registerHandlers({
    processObj,
    log: {
      debug: logger.debug.bind(logger),
      warn: logger.warn.bind(logger),
      error(message) {
        processObj.exitCode = 1;
        logger.error(message);
      },
    },
  });
  let signals;
  try {
    signals = registerSignals({
      processObj,
      exit: false,
      log: logger,
      shutdownHook() {
        // Let the active command complete its cleanup before Node.js exits.
        processObj.exitCode = 1;
      },
    });
    await command();
  } catch (error) {
    processObj.exitCode = 1;
    console.error(redactText(error.message ?? String(error)));
  } finally {
    signals?.removeHandlers();
    handlers.removeHandlers();
  }
}
