import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FilterPanel } from "./filter-panel";
import { CleanGetForm } from "./clean-get-form";
import type { ListBase } from "@/lib/county-slugs";

export type FilterGroup = { name: string; label: string; options: [string, string][]; value?: string; type?: "radio" | "select" };

/** Server-rendered GET filter sidebar shared by the hotels and car-hire listings. */
export function ListingFilters({ action, groups, q, hidden = {}, clearHref }: { action: ListBase; groups: FilterGroup[]; q?: string; hidden?: Record<string, string | undefined>; clearHref?: string }) {
  const active = groups.filter((g) => g.value).length + (q ? 1 : 0);
  return (
    <FilterPanel active={active}>
      <CleanGetForm base={action} className="space-y-5 rounded-2xl border border-line bg-white p-5 lg:sticky lg:top-24">
        {Object.entries(hidden).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
        <input name="q" defaultValue={q} placeholder="Search by name" aria-label="Search" className="h-11 w-full rounded-lg border border-input bg-white px-3 text-sm" />
        {groups.map((g) => (
          <fieldset key={g.name}>
            <legend className="mb-2 text-sm font-extrabold">{g.label}</legend>
            {g.type === "select" ? (
              <select name={g.name} defaultValue={g.value ?? ""} aria-label={g.label} className="h-10 w-full rounded-lg border border-input bg-white px-2 text-sm">
                {g.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            ) : (
              <div className="space-y-1.5 text-sm">
                {g.options.map(([v, l]) => (
                  <label key={v} className="flex cursor-pointer items-center gap-2">
                    <input type="radio" name={g.name} value={v} defaultChecked={(g.value ?? "") === v} className="size-4 accent-[#0d9482]" /> {l}
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        ))}
        <Button type="submit" className="w-full">Apply filters</Button>
        {active > 0 && <Link href={clearHref ?? action} className="block text-center text-xs font-bold text-brand hover:underline">Clear all filters</Link>}
      </CleanGetForm>
    </FilterPanel>
  );
}
