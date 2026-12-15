/** Shown the moment a trip is tapped, shaped like the trip page, while it loads. */
export default function Loading() {
  return (
    <div className="animate-pulse motion-reduce:animate-none" aria-busy="true" aria-label="Loading trip">
      <div className="wrap pt-3 sm:pt-5">
        <div className="h-9 w-56 rounded-full bg-brand-50" />
        <div className="mt-3 aspect-[4/3] w-full rounded-[22px] bg-brand-100/70 sm:aspect-[21/9]" />
      </div>
      <div className="wrap mt-5 grid gap-6 pb-16 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <div className="flex gap-2"><div className="h-7 w-28 rounded-full bg-brand-50" /><div className="h-7 w-24 rounded-full bg-accent-50" /></div>
          <div className="mt-4 h-9 w-11/12 rounded-xl bg-sand-200" />
          <div className="mt-2 h-9 w-2/3 rounded-xl bg-sand-200" />
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 rounded-2xl bg-sand" />)}</div>
          <div className="mt-8 space-y-3">{Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-3"><div className="size-10 shrink-0 rounded-full bg-brand-100" /><div className="flex-1 space-y-2 pt-1"><div className="h-4 w-1/2 rounded bg-sand-200" /><div className="h-3 w-5/6 rounded bg-sand" /></div></div>
          ))}</div>
        </div>
        <div className="h-80 rounded-[26px] bg-sand" />
      </div>
    </div>
  );
}
