import { RevealRoot } from "@/components/marketing/reveal";

/** Public (Persuade-mode) shell. Nav/footer live inside the landing frame
 *  per the approved design; this layout owns scroll-reveal behaviour. */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <RevealRoot>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-pill focus:bg-lime focus:px-5 focus:py-3 focus:font-semibold focus:text-on-lime"
      >
        Skip to content
      </a>
      {children}
    </RevealRoot>
  );
}
