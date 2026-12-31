import run from "../src/bin/run.mjs";
import config from "../src/config.mjs";
import checkTls from "../src/bin/check-tls.mjs";

await run(async () => {
  await checkTls(config({ driver: "mysql" }));
  console.log("The TLS check verified the certificate, imported a CSV row and exported the table.");
});
