import validDate from "./valid-date.mjs";

const months = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(
    Date.UTC(2000, month, 1),
  ),
);
const HOME_PAGE =
  "https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/";

function parseDates(html) {
  const dates = [];
  const labels = /Subscription effective\s+([A-Z][a-z]+) (\d{1,2}), (\d{4})\b/g;
  for (const [, name, day, year] of html.matchAll(labels)) {
    const month = String(months.indexOf(name) + 1).padStart(2, "0");
    const date = [year, month, day.padStart(2, "0")].join("-");
    if (validDate(date)) dates.push(date);
  }
  return [...new Set(dates)].sort((a, b) => b.localeCompare(a));
}

export default async function availableDates(url = HOME_PAGE) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`FAA HTTP ${response.status}`);
  return parseDates(await response.text());
}
