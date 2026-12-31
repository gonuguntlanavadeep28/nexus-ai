"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { ChromeForm } from "./chrome-form";

const HeroScene = dynamic(() => import("./hero-scene"), {
  ssr: false,
  loading: () => null,
});

class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function webglSupported() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl")),
    );
  } catch {
    return false;
  }
}

/**
 * Hero visual orchestrator: real-time R3F chrome knot when WebGL is
 * available and motion is allowed; otherwise the Phase 04 chrome render
 * over the same photograph (never blank). Separate mobile composition:
 * smaller, repositioned, lower geometry/DPR — not a shrunk desktop scene.
 * Pauses rendering when the hero is offscreen.
 */
export function HeroVisual() {
  const [mode, setMode] = React.useState<"pending" | "3d" | "fallback">("pending");
  const [compact, setCompact] = React.useState(false);
  const [active, setActive] = React.useState(true);
  const wrapRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 1023px)");
    const update = () => {
      setCompact(small.matches);
      setMode(reduced.matches || !webglSupported() ? "fallback" : "3d");
    };
    update();
    reduced.addEventListener("change", update);
    small.addEventListener("change", update);
    return () => {
      reduced.removeEventListener("change", update);
      small.removeEventListener("change", update);
    };
  }, []);

  React.useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry?.isIntersecting ?? true),
      { rootMargin: "120px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fallback = (
    <ChromeForm className="pointer-events-none absolute top-[17%] -right-[8%] z-[3] w-[58vw] opacity-75 sm:top-[22%] sm:right-[4%] sm:w-[min(520px,44vw)] sm:opacity-95 lg:top-[26%] lg:right-[11%] lg:w-[min(480px,33vw)]" />
  );

  if (mode !== "3d") {
    // Pending (SSR/first paint), reduced-motion, or no WebGL: fallback imagery.
    return (
      <div ref={wrapRef} data-hero-visual={mode} className="contents">
        {fallback}
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      data-hero-visual="3d"
      aria-hidden
      className="pointer-events-none absolute z-[3] top-[19%] -right-[34%] h-[38svh] w-[72vw] opacity-55 sm:top-[12%] sm:right-[0%] sm:h-[54svh] sm:w-[56vw] sm:opacity-95 lg:top-[14%] lg:right-[4%] lg:h-[62svh] lg:w-[44vw]"
    >
      <SceneErrorBoundary fallback={fallback}>
        <HeroScene compact={compact} active={active} />
      </SceneErrorBoundary>
    </div>
  );
}
