"use client";

import { useState } from "react";

const BASE = (process.env.NEXT_PUBLIC_IMAGE_BASE || "").replace(/\/$/, "");
function toSrc(u?: string | null): string | null {
  if (!u) return null;
  if (u.startsWith("http")) return u;
  const p = u.startsWith("/") ? u : `/uploads/${u}`;
  return BASE ? BASE + p : p;
}

/** Uploaded image with graceful fallback. `fit="contain"` keeps the whole car
 *  visible on a light panel (catalog look); `cover` fills (editorial/covers). */
export function CarImage({
  url, alt, tag, fit = "cover",
}: { url?: string | null; alt: string; tag?: string; fit?: "cover" | "contain" }) {
  const [err, setErr] = useState(false);
  const src = toSrc(url);
  if (!src || err) {
    return (
      <div className="ph" style={{ position: "absolute", inset: 0 }}>
        <span className="ph-tag">{tag || alt}</span>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setErr(true)}
      style={{
        position: "absolute", inset: 0, width: "100%", height: "100%",
        objectFit: fit,
        background: fit === "contain" ? "#f4f6f9" : undefined,
      }}
    />
  );
}
