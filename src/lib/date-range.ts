/** Dashboard date filters, computed in Nairobi time (UTC+3, no daylight saving). */
export const RANGES = [
  ["today", "Today"], ["yesterday", "Yesterday"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["90d", "Last 90 days"],
  ["month", "This month"], ["last_month", "Last month"], ["year", "This year"], ["custom", "Custom"],
] as const;

const DAY = 86_400_000;
const EAT = 3 * 3_600_000;
const ymd = (d: Date) => d.toISOString().slice(0, 10);

export function resolveRange(range = "30d", from?: string, to?: string) {
  const nowEat = new Date(Date.now() + EAT);
  const today = new Date(Date.UTC(nowEat.getUTCFullYear(), nowEat.getUTCMonth(), nowEat.getUTCDate()));
  let start = new Date(today.getTime() - 29 * DAY);
  let end = today;
  switch (range) {
    case "today": start = today; break;
    case "yesterday": start = end = new Date(today.getTime() - DAY); break;
    case "7d": start = new Date(today.getTime() - 6 * DAY); break;
    case "90d": start = new Date(today.getTime() - 89 * DAY); break;
    case "month": start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)); break;
    case "last_month":
      start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));
      end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0));
      break;
    case "year": start = new Date(Date.UTC(today.getUTCFullYear(), 0, 1)); break;
    case "custom":
      if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) start = new Date(from + "T00:00:00Z");
      if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) end = new Date(to + "T00:00:00Z");
      if (end < start) [start, end] = [end, start];
      break;
  }
  return {
    range,
    fromDay: ymd(start),
    toDay: ymd(end),
    // timestamps bounding the Nairobi days
    fromTs: new Date(start.getTime() - EAT).toISOString(),
    toTs: new Date(end.getTime() + DAY - EAT - 1).toISOString(),
    days: Math.round((end.getTime() - start.getTime()) / DAY) + 1,
  };
}

/** Every day in the range, so charts show zero days instead of gaps. */
export function dayList(fromDay: string, toDay: string) {
  const out: string[] = [];
  for (let t = new Date(fromDay + "T00:00:00Z").getTime(); t <= new Date(toDay + "T00:00:00Z").getTime() && out.length < 400; t += DAY) out.push(ymd(new Date(t)));
  return out;
}
