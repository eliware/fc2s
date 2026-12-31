import validDate from "./valid-date.mjs";
const DATA_FILE = "https://nfdc.faa.gov/webContent/28DaySub/extra/d_M_Y_CSV.zip";

export default function dataUrl(date) {
  if (!validDate(date)) throw new Error("Invalid date");
  const value = new Date(date + "T00:00:00Z");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatToParts(value);
  const formatted = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return DATA_FILE.replace("d_M_Y", `${formatted.day}_${formatted.month}_${formatted.year}`);
}
