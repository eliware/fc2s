import run from "../src/bin/run.mjs";
import runProcess from "../src/process/current.mjs";

await run(async () => {
  console.log((await runProcess("current", { driver: "sqlite" })).join("\n"));
});
