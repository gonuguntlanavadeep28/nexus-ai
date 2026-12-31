"use client";

import { Toaster as Sonner } from "sonner";

function Toaster() {
  return (
    <Sonner
      theme="dark"
      position="bottom-center"
      toastOptions={{
        style: {
          background: "#181818",
          border: "1px solid rgba(255,255,255,.12)",
          color: "#f5f5f2",
          borderRadius: "999px",
          fontFamily: "var(--font-sans)",
        },
      }}
    />
  );
}

export { Toaster };
