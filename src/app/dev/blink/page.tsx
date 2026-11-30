"use client";

/** Development-only: try the blink transition. /dev/blink */

import { notFound, useRouter } from "next/navigation";
import { useBlink } from "@/context/BlinkContext";

export default function BlinkPreviewPage() {
  const router = useRouter();
  const { blink } = useBlink();
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", background: "#05060b" }}>
      <button
        type="button"
        className="home-btn-start px-8 py-4"
        onClick={() => blink(() => router.replace("/dev/table?n=6&turn=me"))}
      >
        Göz kırp → masa
      </button>
    </main>
  );
}
