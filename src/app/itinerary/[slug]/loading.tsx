/** Shown instantly while an itinerary loads. */
export default function Loading() {
  return (
    <div className="min-h-dvh bg-sand" aria-busy="true" aria-label="Loading itinerary">
      <div className="h-[68px] border-b border-sand-200 bg-sand" />
      <div className="mx-auto max-w-[880px] animate-pulse bg-white motion-reduce:animate-none sm:mt-8 sm:rounded-md">
        <div className="h-[420px] bg-brand-700/80" />
        <div className="space-y-3 p-6">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="flex gap-4"><div className="size-12 shrink-0 rounded-full bg-brand-100" /><div className="flex-1 space-y-2 pt-1"><div className="h-4 w-1/2 rounded bg-sand-200" /><div className="h-3 w-4/5 rounded bg-sand" /></div></div>)}</div>
      </div>
    </div>
  );
}
