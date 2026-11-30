"use client";

import { useLanguage } from "@/context/LanguageContext";
import { BodyPortal } from "./BodyPortal";
import { OccultEye } from "./OccultEye";

type RoundTransitionOverlayProps = {
  roundNumber: number;
  starterName: string;
};

export function RoundTransitionOverlay({
  roundNumber,
  starterName,
}: RoundTransitionOverlayProps) {
  const { translate } = useLanguage();

  return (
    <BodyPortal>
      <div className="round-overlay round-overlay-transition fixed inset-0 z-[200] flex items-center justify-center p-4">
        <div className="theme-overlay-backdrop absolute inset-0" />

        <div className="relative z-10 w-full max-w-sm text-center animate-transition-in">
          <div className="transition-sigil">
            <OccultEye size={124} mode="open" />
            <span className="transition-round-num">{roundNumber}</span>
          </div>

          <h2 className="theme-overlay-title">{translate("roundTransitionTitle")}</h2>
          <p className="theme-overlay-sub mt-3 text-lg">
            {translate("roundTransitionSubtitle", {
              round: roundNumber,
              name: starterName,
            })}
          </p>

          <div className="theme-progress-track mt-8">
            <div className="theme-progress-bar transition-progress" />
          </div>
        </div>
      </div>
    </BodyPortal>
  );
}
