import run from "../src/bin/run.mjs";
import processDate from "../src/process.mjs";

const verbose = globalThis.process.argv.includes("--verbose");
if (verbose) process.env.FC2S_VERBOSE = "1";
const date = globalThis.process.argv.find((x) => /^\d{4}-\d{2}-\d{2}$/.test(x));
if (!date) {
  console.error("Usage: node bin/get_date.mjs YYYY-MM-DD [--verbose]");
  globalThis.process.exitCode = 1;
} else {
  await run(async () => {
    console.log(await processDate(date));
  });
}
