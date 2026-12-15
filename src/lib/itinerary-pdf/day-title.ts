/** "Day 2 — Full day in the Mara" → "Full day in the Mara". Companies often repeat the day number in the title. */
export function dayTitle(title: string, day: number) {
  const cut = (title ?? "").replace(new RegExp(`^\\s*day\\s*0?${day}\\s*[:.\\-–—|]*\\s*`, "i"), "").trim();
  return cut || title || `Day ${day}`;
}
