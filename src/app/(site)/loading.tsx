/** Shown instantly while a page loads, so a click always gives feedback straight away. */
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl animate-pulse px-4 py-8" aria-busy="true" aria-label="Loading">
      <div className="h-4 w-40 rounded bg-line/70" />
      <div className="mt-4 h-9 w-2/3 max-w-lg rounded-lg bg-line/70" />
      <div className="mt-3 h-4 w-1/2 max-w-md rounded bg-line/50" />
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="aspect-[16/10] bg-line/60" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 rounded bg-line/70" />
              <div className="h-3 w-1/2 rounded bg-line/50" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
