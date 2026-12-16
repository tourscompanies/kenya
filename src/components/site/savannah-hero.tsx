import Link from "next/link";

/** Animated savannah: sunset sky, Kilimanjaro, acacias and animals walking across. Motion stops for reduced-motion users. */
export function SavannahHero() {
  const walkers = [
    { e: "🐘", size: "text-5xl sm:text-6xl", dur: "38s", delay: "0s", bottom: "120px" },
    { e: "🦒", size: "text-5xl sm:text-6xl", dur: "46s", delay: "-12s", bottom: "126px" },
    { e: "🦓", size: "text-3xl sm:text-4xl", dur: "30s", delay: "-6s", bottom: "100px" },
    { e: "🦓", size: "text-3xl sm:text-4xl", dur: "30s", delay: "-8s", bottom: "96px" },
    { e: "🦁", size: "text-4xl sm:text-5xl", dur: "34s", delay: "-20s", bottom: "88px" },
    { e: "🦏", size: "text-4xl sm:text-5xl", dur: "52s", delay: "-30s", bottom: "108px" },
  ];
  return (
    <section className="relative isolate overflow-hidden bg-[#f4a261]">
      <svg aria-hidden="true" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 -z-10 h-full w-full">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0D9482" /><stop offset=".45" stopColor="#e8894f" /><stop offset=".8" stopColor="#f6b26b" /><stop offset="1" stopColor="#f9d29b" />
          </linearGradient>
          <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff3c4" /><stop offset=".6" stopColor="#ffd27a" /><stop offset="1" stopColor="#ffd27a" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="1440" height="560" fill="url(#sky)" />
        <circle cx="1060" cy="300" r="150" fill="url(#sun)" className="motion-safe:animate-[quest-glow_6s_ease-in-out_infinite]" />
        {/* Kilimanjaro */}
        <path d="M760 360 L960 250 Q985 236 1010 250 L1220 360 Z" fill="#b9694a" opacity=".55" />
        <path d="M940 262 Q985 232 1030 262 L1005 275 L985 266 L965 276 Z" fill="#fff7ec" opacity=".9" />
        {/* far hills */}
        <path d="M0 380 Q240 330 480 372 T960 360 T1440 350 L1440 560 L0 560 Z" fill="#c9784f" opacity=".7" />
        <path d="M0 420 Q300 380 620 412 T1240 400 T1440 410 L1440 560 L0 560 Z" fill="#a85e3c" opacity=".55" />
        {/* ground */}
        <path d="M0 450 Q360 425 720 448 T1440 440 L1440 560 L0 560 Z" fill="#7a4a2a" />
        {/* acacias */}
        {[[700, 446, .7], [1310, 444, 1.1]].map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill="#3d2615">
            <path d="M-4 0 L-2 -70 Q-30 -88 -60 -92 Q-20 -100 0 -86 Q24 -100 66 -94 Q30 -86 4 -70 L5 0 Z" />
            <ellipse cx="0" cy="-104" rx="92" ry="20" />
            <ellipse cx="-30" cy="-114" rx="50" ry="14" />
          </g>
        ))}
        {/* birds */}
        <g fill="none" stroke="#3d2615" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" className="motion-safe:animate-[quest-birds_24s_linear_infinite]">
          <path d="M200 70 q10 -10 20 0 q10 -10 20 0" /><path d="M250 52 q8 -8 16 0 q8 -8 16 0" /><path d="M230 92 q7 -7 14 0 q7 -7 14 0" />
        </g>
      </svg>
      {/* Walking animals */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 top-1/2 -z-10 overflow-hidden">
        {walkers.map((w, i) => (
          <span key={i} className={`absolute left-full ${w.size} drop-shadow-[0_6px_6px_#0004] motion-safe:animate-[quest-walk_linear_infinite] motion-reduce:left-[20%]`}
            style={{ animationDuration: w.dur, animationDelay: w.delay, bottom: w.bottom }}>
            <span className="inline-block motion-safe:animate-[quest-bob_1.2s_ease-in-out_infinite]">{w.e}</span>
          </span>
        ))}
      </div>
      <div className="wrap relative pb-44 pt-8 text-white sm:pb-52 sm:pt-12">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold text-white/85"><Link href="/" className="hover:underline">Home</Link> <span aria-hidden>›</span> <Link href="/packages" className="hover:underline">Packages</Link> <span aria-hidden>›</span> <span>Plan a safari</span></nav>
        <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] backdrop-blur">🎮 Kenya Safari Quest · about 2 minutes</p>
        <h1 className="mt-3 max-w-2xl text-[clamp(32px,5vw,58px)] font-bold leading-[1.04] tracking-[-0.03em] drop-shadow-[0_2px_10px_#0003]">Plan your safari and collect the Big Five</h1>
        <p className="mt-3 max-w-xl text-[17px] text-white/95 drop-shadow-[0_1px_6px_#0003]">Answer six quick questions, earn a stamp for each, and get your safari match with a sample route. Free, with no booking needed.</p>
        <a href="#quest" className="mt-6 inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-6 text-[15px] font-bold text-[#c23700] shadow-[0_12px_30px_-12px_#0006] hover:bg-[#fff7f2]">Start the quest <span aria-hidden>🦁</span></a>
      </div>
    </section>
  );
}
