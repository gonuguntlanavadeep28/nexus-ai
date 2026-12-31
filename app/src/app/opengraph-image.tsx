import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0a0a",
          color: "#f5f5f0",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, letterSpacing: 6, color: "#c8f31d" }}>
          ● AI CAREER PLATFORM · INDIA
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 118, fontWeight: 800, lineHeight: 1 }}>
            {site.name}
            <span style={{ color: "#c8f31d" }}>.</span>
          </div>
          <div style={{ display: "flex", fontSize: 52, marginTop: 18, color: "#d8d8d0" }}>
            Your Education. Your Skills. Your Future.
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#9a9a92" }}>
          AI mentor · Resume analyser · Interview prep · Verified colleges
        </div>
      </div>
    ),
    size,
  );
}
