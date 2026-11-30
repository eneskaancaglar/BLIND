"use client";

/**
 * Development-only device wall: the table preview at common screen sizes.
 * /dev/devices?n=6&phase=bidding&turn=me
 */

import { notFound, useSearchParams } from "next/navigation";
import { Suspense } from "react";

const DEVICES = [
  { name: "Telefon (dikey)", w: 390, h: 844 },
  { name: "Telefon (yatay)", w: 844, h: 390 },
  { name: "Tablet (dikey)", w: 768, h: 1024 },
  { name: "Tablet (yatay)", w: 1024, h: 768 },
  { name: "Masaüstü", w: 1440, h: 900 },
];

function Wall() {
  const params = useSearchParams();
  const query = params.toString();
  const zoom = 0.42;
  return (
    <main style={{ display: "flex", flexWrap: "wrap", gap: 24, padding: 24, background: "#111", minHeight: "100vh" }}>
      {DEVICES.map((d) => (
        <figure key={d.name} style={{ margin: 0 }}>
          <figcaption style={{ color: "#ccc", font: "12px system-ui", marginBottom: 6 }}>
            {d.name} — {d.w}×{d.h}
          </figcaption>
          <div style={{ width: d.w * zoom, height: d.h * zoom, overflow: "hidden", border: "1px solid #333", borderRadius: 8 }}>
            <iframe
              title={d.name}
              src={`/dev/table?${query}`}
              style={{ width: d.w, height: d.h, border: 0, transform: `scale(${zoom})`, transformOrigin: "0 0" }}
            />
          </div>
        </figure>
      ))}
    </main>
  );
}

export default function DevicesPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Wall />
    </Suspense>
  );
}
