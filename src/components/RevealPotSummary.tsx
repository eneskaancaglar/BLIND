"use client";

import { useLanguage } from "@/context/LanguageContext";
import type { RevealResult } from "@/lib/types";

type RevealPotSummaryProps = {
  result: RevealResult;
  bidCount: number;
};

export function RevealPotSummary({ result, bidCount }: RevealPotSummaryProps) {
  const { translate } = useLanguage();
  const openerLoses = result.actualCount >= bidCount;
  const winnerName = openerLoses ? result.lastBidderName : result.openerName;

  // compact: the full breakdown lives in the result panel below
  return (
    <div className="reveal-pot-summary reveal-pot-compact" title={winnerName}>
      <p className="table-center-bid-label">{translate("revealCount")}</p>
      <p className="reveal-pot-count">
        <span>{result.actualCount}</span>
        <span className="reveal-pot-of">/ {bidCount}</span>
      </p>
      <p className="reveal-pot-loser">
        <span>{translate("revealLoser")}:</span> {result.loserName}
      </p>
    </div>
  );
}
