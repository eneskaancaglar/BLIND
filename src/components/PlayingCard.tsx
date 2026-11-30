"use client";

import Image from "next/image";
import imageBounds from "@/lib/cardImageBounds.json";
import type { CSSProperties } from "react";
import { cardMatchesBid } from "@/lib/gameLogic";
import { getCardBackImage, getCardFaceImage } from "@/lib/cardAssets";
import { Card, CardBackColor, Rank } from "@/lib/types";

export type CardSize = "xs" | "sm" | "md" | "lg" | "xl";

export const CARD_DIMENSIONS: Record<CardSize, { width: number; height: number }> = {
  xs: { width: 38, height: 54 },
  sm: { width: 52, height: 75 },
  md: { width: 57, height: 80 },
  lg: { width: 66, height: 94 },
  xl: { width: 80, height: 114 },
};

type PlayingCardProps = {
  card?: Card;
  hidden?: boolean;
  blind?: boolean;
  size?: CardSize;
  faceDown?: boolean;
  backColor?: CardBackColor;
  tilt?: "hand" | "table" | "flat";
  highlight?: boolean;
  highlightRank?: Rank;
  className?: string;
  style?: CSSProperties;
  /** Plays a 3D back → face flip when mounted (card reveal). */
  revealFlip?: boolean;
  /** Seconds before the flip starts. */
  flipDelay?: number;
};

function CardImage({
  src,
  alt,
  size,
  blindOverlay,
}: {
  src: string;
  alt: string;
  size: CardSize;
  blindOverlay?: boolean;
}) {
  const bounds = (imageBounds as Record<string, { width: number; height: number; left: number; top: number }>)[src];
  // Pre-sized, sharpened copies (scripts/build-hd-cards.mjs) stay crisp at table size.
  const displaySrc = src.replace(/^\/cards\/(.*)\.png$/, "/cards-hd/$1.webp");
  return (
    <div className="card-body-flat" style={CARD_DIMENSIONS[size]}>
      <Image
        src={displaySrc}
        alt={alt}
        width={300}
        height={450}
        style={bounds ? { position: "absolute", maxWidth: "none", width: `${bounds.width}%`, height: `${bounds.height}%`, left: `${bounds.left}%`, top: `${bounds.top}%` } : undefined}
        sizes="(max-width:640px) 80px, 120px"
        className="card-flat-img"
        draggable={false}
        unoptimized
      />
      {blindOverlay ? (
        <div className="card-blind-veil">
          <span>?</span>
        </div>
      ) : null}
    </div>
  );
}

export function PlayingCard({
  card,
  hidden,
  blind,
  size = "md",
  faceDown,
  backColor,
  highlight = false,
  highlightRank,
  className = "",
  style,
  revealFlip = false,
  flipDelay = 0,
}: PlayingCardProps) {
  const showBack = hidden || blind || faceDown || !card;
  const resolvedBack = backColor ?? card?.backColor ?? "blue";
  const isHighlighted =
    highlight || Boolean(card && highlightRank && cardMatchesBid(card, highlightRank));
  const isDimmed = Boolean(card && !showBack && highlightRank && !isHighlighted);
  const isWild = Boolean(card && !showBack && card.rank === "2" && isHighlighted);
  const sceneClass = `card-scene card-scene-flat ${isHighlighted ? "card-bid-highlight" : ""} ${
    isDimmed ? "card-dim" : ""
  } ${isWild ? "card-wild" : ""} ${className}`;

  if (revealFlip && card && !showBack) {
    return (
      <div
        className={`${sceneClass} card-flip`}
        style={{ ...style, ["--flip-delay" as string]: `${flipDelay}s` }}
      >
        <div className="card-flip-inner" style={CARD_DIMENSIONS[size]}>
          <div className="card-flip-face card-flip-front">
            <CardImage
              src={getCardFaceImage(card.rank, card.suit)}
              alt={`${card.rank} ${card.suit}`}
              size={size}
            />
          </div>
          <div className="card-flip-face card-flip-back">
            <CardImage src={getCardBackImage(resolvedBack)} alt="" size={size} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={sceneClass}
      style={style}
    >
      {showBack ? (
        <CardImage
          src={getCardBackImage(resolvedBack)}
          alt="Card back"
          size={size}
          blindOverlay={blind}
        />
      ) : card ? (
        <CardImage
          src={getCardFaceImage(card.rank, card.suit)}
          alt={`${card.rank} ${card.suit}`}
          size={size}
        />
      ) : null}
    </div>
  );
}
