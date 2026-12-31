import Image from "next/image";

/**
 * Glossy liquid-chrome torus knot (generated 3D-render asset, lime
 * reflections), alpha-matted from its black ground so the form sits inside
 * the hero photograph like the Concept H reference.
 * Decorative; float animation is disabled under prefers-reduced-motion.
 */
function ChromeForm({ className }: { className?: string }) {
  return (
    <div aria-hidden className={className}>
      <Image
        src="/chrome-knot-alpha.webp"
        alt=""
        width={1600}
        height={1200}
        priority
        sizes="(max-width: 1024px) 62vw, 40vw"
        className="chrome-float h-auto w-full drop-shadow-[0_36px_50px_rgba(0,0,0,0.55)]"
      />
    </div>
  );
}

export { ChromeForm };
