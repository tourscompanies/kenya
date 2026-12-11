/** Shown the instant an admin link is clicked (and prefetched with the link), while the page's data loads. */
export default function Loading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <div className="h-7 w-56 rounded-lg bg-[#e3e7ec]" />
          <div className="mt-2 h-4 w-80 max-w-full rounded bg-[#eceff3]" />
        </div>
        <div className="h-9 w-32 rounded-lg bg-[#e3e7ec]" />
      </div>
      <div className="mb-4 flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-8 w-24 rounded-lg bg-[#eceff3]" />)}
      </div>
      <div className="rounded-xl bg-white p-5 shadow-[0_2px_6px_#22303e0d]">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-t border-[#f0f2f5] py-3.5 first:border-0">
            <div className="size-9 rounded-lg bg-[#eceff3]" />
            <div className="h-4 flex-1 rounded bg-[#eceff3]" />
            <div className="h-4 w-24 rounded bg-[#eceff3]" />
            <div className="h-6 w-16 rounded-full bg-[#eceff3]" />
          </div>
        ))}
      </div>
    </div>
  );
}
