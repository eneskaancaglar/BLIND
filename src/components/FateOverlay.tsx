"use client";

import { useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { BodyPortal } from "./BodyPortal";
import { OccultEye } from "./OccultEye";

export type FateKind = "blind" | "eliminated" | "revived";

export type FateEvent = {
  id: string;
  kind: FateKind;
  name: string;
  isMe: boolean;
};

type FateOverlayProps = {
  event: FateEvent;
  onDone: () => void;
  durationMs?: number;
};

/** Full-screen dramatic moment: a player goes BLIND, is eliminated, or escapes BLIND. */
export function FateOverlay({ event, onDone, durationMs = 3000 }: FateOverlayProps) {
  const { translate } = useLanguage();

  useEffect(() => {
    const timer = window.setTimeout(onDone, durationMs);
    return () => window.clearTimeout(timer);
  }, [event.id, onDone, durationMs]);

  const key =
    event.kind === "blind" ? "Blind" : event.kind === "eliminated" ? "Elim" : "Revive";
  const title = translate(
    (event.isMe ? `fate${key}MeTitle` : `fate${key}Title`) as Parameters<typeof translate>[0],
    { name: event.name }
  );
  const sub = translate(
    (event.isMe ? `fate${key}MeSub` : `fate${key}Sub`) as Parameters<typeof translate>[0],
    { name: event.name }
  );

  return (
    <BodyPortal>
      <div
        className={`fate-overlay fate-overlay--${event.kind}`}
        role="status"
        aria-live="assertive"
        onClick={onDone}
      >
        <div className="fate-backdrop" />
        <div className="fate-content">
          <div className="fate-sigil">
            <OccultEye
              size={132}
              mode={event.kind === "revived" ? "open" : "static"}
              tone={event.kind === "revived" ? "brass" : "blood"}
            />
            {event.kind !== "revived" ? <span className="fate-blindfold" /> : null}
          </div>
          <h2 className="fate-title">{title}</h2>
          <span className="fate-rule" aria-hidden />
          <p className="fate-sub">{sub}</p>
        </div>
      </div>
    </BodyPortal>
  );
}
