import run from "../src/bin/run.mjs";
import availableDates from "../src/fetch-faa.mjs";
import formatDates from "../src/format-dates.mjs";

await run(async () => {
  console.log(formatDates(await availableDates()));
});
