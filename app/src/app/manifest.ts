import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NEXUS AI — Student to Hired",
    short_name: "NEXUS",
    description:
      "An AI career platform for Indian college students. Resumes, roadmaps, interviews and honest college data.",
    id: "/",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    lang: "en-IN",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      { src: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png", purpose: "any" },
    ],
    shortcuts: [
      { name: "AI Mentor", url: "/mentor", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Colleges", url: "/colleges", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Roadmap", url: "/roadmap", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
