const words = ["Resume", "Skills", "Interviews", "Internships", "Placements", "Roadmaps"];

/** One diagonal lime marquee maximum (Concept H). CSS animation; pauses
 *  under prefers-reduced-motion via globals.css. Decorative: aria-hidden,
 *  with a screen-reader summary. */
function Marquee({ clipped = false }: { clipped?: boolean }) {
  const row = [...words, ...words];
  return (
    <div
      className={clipped ? "relative overflow-hidden" : "relative -mx-3 overflow-hidden py-10"}
      aria-label="Resume, skills, interviews, internships, placements and roadmaps"
    >
      <div aria-hidden className={`${clipped ? "-rotate-[1.1deg] scale-[1.02]" : "-rotate-2"} bg-lime py-3`}>
        <div className="marquee-track">
          {[0, 1].map((half) => (
            <div key={half} className="flex shrink-0 items-center">
              {row.map((word, i) => (
                <span
                  key={`${half}-${i}`}
                  className="flex items-center gap-6 pr-6 font-mono text-sm font-semibold tracking-[0.14em] whitespace-nowrap text-on-lime uppercase"
                >
                  {word} <span aria-hidden>→</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export { Marquee };
