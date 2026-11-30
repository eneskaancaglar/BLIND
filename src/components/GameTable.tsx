"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { OpponentSeatLayout } from "@/lib/seatLayout";
import { fitTable, seatPlayers, toPercent } from "@/lib/tableLayout";
import { getHandDisplayCount, getBlindMode } from "@/lib/gameLogic";
import { ChatMessage, Player, Rank, RevealResult, Room } from "@/lib/types";
import { BidHistoryButton, BidHistoryPanel } from "./BidHistoryPanel";
import { CardFan } from "./CardFan";

import { EmojiChat } from "./EmojiChat";
import { OpponentSeat } from "./OpponentSeat";
import { RevealPotSummary } from "./RevealPotSummary";
import { SoundToggle } from "./SoundToggle";
import { PlayerAvatar } from "./PlayerAvatar";
import { HorrorAtmosphere } from "./HorrorAtmosphere";
import type { EyeGaze } from "./LivingEye";
import { OccultEye } from "./OccultEye";
import dynamic from "next/dynamic";

// three.js eyeball, client-only and in its own chunk
const PhotoEyeBall = dynamic(() => import("./PhotoEyeBall"), { ssr: false, loading: () => null });

/** The frame's almond (viewBox 120) as a CSS clip path for a box of `size` px. */
function almondClip(size: number) {
  const k = size / 120;
  const f = (v: number) => (v * k).toFixed(2);
  return `path("M${f(18)} ${f(60)}C${f(30)} ${f(40)} ${f(46)} ${f(32)} ${f(60)} ${f(32)}S${f(90)} ${f(40)} ${f(102)} ${f(60)}C${f(90)} ${f(80)} ${f(74)} ${f(88)} ${f(60)} ${f(88)}S${f(30)} ${f(80)} ${f(18)} ${f(60)}Z")`;
}
import { RealisticTable } from "./RealisticTable";

type GameTableProps = {
  room: Room;
  roomCode: string;
  me: Player | undefined;
  opponents: Player[];
  playerId: string;
  turnPlayerId?: string;
  showAllCards: boolean;
  highlightRank?: Rank | null;
  revealResult?: RevealResult | null;
  compactDock?: boolean;
  animateDeal?: boolean;
  dealKey?: string | number;
  children?: React.ReactNode;
  onHomeClick?: () => void;
  /** One-shot effect classes on the shell (shake, blood flash). */
  fxClass?: string;
};

export function GameTable({
  room,
  roomCode,
  me,
  opponents,
  playerId,
  turnPlayerId,
  showAllCards,
  highlightRank,
  revealResult,
  compactDock = false,
  animateDeal,
  dealKey,
  children,
  onHomeClick,
  fxClass = "",
}: GameTableProps) {
  const { translate } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [showBidHistory, setShowBidHistory] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => {
      setStageSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);
  const blindMode = getBlindMode(room);
  const bidHistory = room.bidHistory ?? [];

  useEffect(() => {
    setShowBidHistory(false);
  }, [room.roundNumber, room.phase]);
  // Physical seating around the table (viewer at seat 0, bottom centre).
  const seated = useMemo(
    () => seatPlayers(me ? [me, ...opponents] : opponents, playerId),
    [me, opponents, playerId]
  );
  const fit = useMemo(
    () => fitTable(stageSize ?? { w: 440, h: 680 }, seated.length),
    [stageSize, seated.length]
  );
  const tableLayout = fit.layout;
  const tableScale = stageSize ? fit.scale : 0;
  const seatedOpponents = useMemo(() => {
    const frame = tableLayout.frame;
    return seated.flatMap((player, seatIndex) => {
      if (player.id === playerId) return [];
      const seat = tableLayout.seats[seatIndex];
      if (!seat) return [];
      const layout: OpponentSeatLayout = {
        seat: "bottom",
        avatar: toPercent(seat.avatar, frame),
        cards: toPercent(seat.cards, frame),
        // cards lie in front of their owner, facing them
        rotate: seat.rotate,
      };
      return [{ player, layout, seatIndex }];
    });
  }, [seated, tableLayout, playerId]);
  const crowdedTable = tableLayout.opponentCardSize === "xs";
  const handCount = me ? getHandDisplayCount(me, blindMode) : 0;

  const playerHandAnchor = toPercent(tableLayout.hand.center, tableLayout.frame);
  const tableCenter = toPercent(tableLayout.bid, tableLayout.frame);
  const eyeCenter = toPercent(tableLayout.eye.center, tableLayout.frame);
  const localSeat = toPercent(tableLayout.seats[0]?.avatar ?? { x: 0, y: 0 }, tableLayout.frame);
  const seesOwnCards = Boolean(me && !me.isBlind && me.cards.length > 0);
  const isBiddingPhase = room.phase === "bidding";
  const handSize = "lg";
  const handSpread = "wide";
  const handMaxVisible = 10;
  const isMyTurn = turnPlayerId === playerId;
  const deckCount = room.deckCount ?? 1;

  const turnName =
    opponents.find((p) => p.id === turnPlayerId)?.name ??
    (turnPlayerId === playerId ? me?.name : undefined);

  const phaseLabel =
    room.status === "finished"
      ? translate("statusFinished")
      : room.phase === "revealed"
        ? translate("statusRevealed")
        : translate("statusBidding");

  function renderHand() {
    if (!me) {
      return null;
    }
    if (me.isEliminated) {
      return <p className="text-center text-[10px] text-amber-100/70">{translate("eliminated")}</p>;
    }
    if (seesOwnCards || (showAllCards && me.cards.length > 0)) {
      return (
        <CardFan
          cards={me.cards}
          size={handSize}
          spread={handSpread}
          tilt="flat"
          fanStyle="classic"
          seatPosition="bottom"
          deckCount={deckCount}
          maxVisible={handMaxVisible}
          animateDeal={animateDeal}
          dealKey={dealKey}
          highlightRank={highlightRank ?? undefined}
        />
      );
    }
    if (me.isBlind && handCount > 0 && !showAllCards) {
      return (
        <CardFan
          count={handCount}
          blind
          size={handSize}
          spread={handSpread}
          tilt="flat"
          fanStyle="classic"
          seatPosition="bottom"
          deckCount={deckCount}
          maxVisible={handMaxVisible}
          animateDeal={animateDeal}
          dealKey={dealKey}
        />
      );
    }
    if (me.isBlind && showAllCards && me.cards.length > 0) {
      return (
        <CardFan
          cards={me.cards}
          revealFlip
          revealDelay={0.1}
          size={handSize}
          spread={handSpread}
          tilt="flat"
          fanStyle="classic"
          seatPosition="bottom"
          deckCount={deckCount}
          maxVisible={handMaxVisible}
          highlightRank={highlightRank ?? undefined}
        />
      );
    }
    if (me.isBlind) {
      return (
        <p className="text-center text-[10px] text-amber-100/75">
          {blindMode === "HIDDEN_CARDS_BLIND"
            ? translate("blindHiddenCards")
            : translate("blindNoCards")}
        </p>
      );
    }
    return (
      <CardFan
        cards={me.cards}
        size={handSize}
        spread={handSpread}
        tilt="flat"
        fanStyle="classic"
        seatPosition="bottom"
        maxVisible={handMaxVisible}
        animateDeal={animateDeal}
        dealKey={dealKey}
        highlightRank={highlightRank ?? undefined}
      />
    );
  }

  const isRevealed = room.phase === "revealed" && Boolean(revealResult);

  // The eye looks at whoever must act — or, after a reveal, at the loser.
  // (2D sigil: a direction for the iris; the local player sits straight below.)
  const eyeTargetId =
    room.status === "finished"
      ? null
      : isRevealed
        ? revealResult?.loserId ?? null
        : isBiddingPhase
          ? turnPlayerId ?? null
          : null;
  const eyeGaze: EyeGaze = (() => {
    if (!eyeTargetId) return { kind: "idle" };
    if (eyeTargetId === playerId) return { kind: "viewer" };
    const seatIndex = seated.findIndex((p) => p.id === eyeTargetId);
    const seat = tableLayout.seats[seatIndex];
    if (!seat) return { kind: "idle" };
    return {
      kind: "point",
      x: seat.avatar.x - tableLayout.eye.center.x,
      y: seat.avatar.y - tableLayout.eye.center.y,
      reach: tableLayout.eye.reach,
    };
  })();
  const eyeLook: { x: number; y: number } | null =
    eyeGaze.kind === "viewer"
      ? { x: 0, y: 1 }
      : eyeGaze.kind === "point"
        ? (() => {
            const dist = Math.hypot(eyeGaze.x, eyeGaze.y) || 1;
            const strength = Math.min(1, dist / (eyeGaze.reach ?? 250));
            return { x: (eyeGaze.x / dist) * strength, y: (eyeGaze.y / dist) * strength };
          })()
        : null;

  function renderCenterPot() {
    if (room.phase === "revealed" && revealResult) {
      return (
        <RevealPotSummary
          result={revealResult}
          bidCount={room.currentBid?.count ?? 0}
        />
      );
    }

    if (isBiddingPhase && room.currentBid) {
      return (
        <div key={`${room.currentBid.count}-${room.currentBid.rank}-${room.currentBid.playerId}`} className="table-center-bid-box">
          <p className="table-center-bid-label">{translate("currentBid")}</p>
          <div className="table-bid-value"><span>{room.currentBid.count}</span><span className="table-bid-times">×</span><span>{room.currentBid.rank}</span></div>
        </div>
      );
    }

    if (isBiddingPhase) {
      return (
        <>
          <p className="table-center-bid-label">{translate("statusBidding")}</p>
          <p className="text-[11px] font-semibold text-amber-50/90">{turnName ?? "..."}</p>
        </>
      );
    }

    return (
      <>
        <p className="text-[8px] font-medium uppercase tracking-wider text-amber-100/75">{phaseLabel}</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-amber-50">
          {turnName ?? "..."}
        </p>
      </>
    );
  }

  return (
    <div
      className={`game-shell game-layout flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden ${
        isBiddingPhase ? "game-bidding" : ""
      } ${isMyTurn && isBiddingPhase ? "game-my-turn" : ""} ${isRevealed ? "game-revealed" : ""} ${fxClass}`}
    >
      <HorrorAtmosphere
        variant="game"
        intensity={isRevealed ? "dread" : isMyTurn && isBiddingPhase ? "tense" : "calm"}
      />
      <header className="game-header relative z-20 flex shrink-0 items-center justify-between gap-1.5 px-2 py-1 sm:px-4 sm:py-1.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-medium text-slate-200 sm:text-sm">
            {roomCode}
            <span className="ml-1.5 text-slate-500">
              {translate("round")} {room.roundNumber}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {room.status === "playing" ? (
            <BidHistoryButton
              bidCount={bidHistory.length}
              active={showBidHistory}
              onClick={() => setShowBidHistory(true)}
            />
          ) : null}
          {onHomeClick ? (
            <button type="button" onClick={onHomeClick} className="home-footer-btn !min-h-7 px-2 py-1 text-[10px]">
              {translate("home")}
            </button>
          ) : null}
          <EmojiChat
            roomCode={roomCode}
            playerId={playerId}
            playerName={me?.name ?? ""}
            onMessagesChange={setMessages}
          />
          <SoundToggle compact />
          <div className="game-header-self ml-0.5 flex items-center gap-1.5 border-l border-white/10 pl-1.5">
            <p className="game-header-self-name hidden max-w-[5.5rem] truncate text-[10px] font-semibold text-amber-100 sm:block">
              {me?.name ?? translate("you")}
            </p>
            <PlayerAvatar player={me} size="sm" isTurn={isMyTurn} title={me?.name} />
          </div>
        </div>
      </header>

      <div className="game-table-stage" ref={stageRef}>
        <div className="game-table-perspective">
          <div
            className={`game-table-frame table-${tableLayout.orientation}`}
            style={{
              width: tableLayout.frame.w,
              height: tableLayout.frame.h,
              transform: `translate(-50%, -50%) scale(${tableScale})`,
              visibility: tableScale > 0 ? "visible" : "hidden",
              ["--opp-fan-w" as string]: `${tableLayout.opponentFanWidth}px`,
              ["--hand-w" as string]: `${tableLayout.hand.width}px`,
              ["--bid-w" as string]: `${tableLayout.bidRect.w}px`,
            }}
          >
            <RealisticTable layout={tableLayout} />

            <div
              className="table-eye"
              aria-hidden
              style={{ left: `${eyeCenter.x}%`, top: `${eyeCenter.y}%` }}
            >
              {(() => {
                const eyePx = Math.round(tableLayout.eye.size * 1.12);
                return (
                  <div className="table-eye-stack" style={{ width: eyePx, height: eyePx }}>
                    {/* the whole eyeball turns inside the frame's almond */}
                    <div className="photo-eye-clip" style={{ clipPath: almondClip(eyePx) }}>
                      <PhotoEyeBall
                        size={eyePx}
                        src="/table/eye-ball.png"
                        lookAt={eyeLook}
                        renderScale={tableScale}
                      />
                    </div>
                    <OccultEye
                      size={eyePx}
                      mode="target"
                      lookAt={{ x: 0, y: 0 }}
                      tone={isRevealed ? "blood" : "brass"}
                      iris="frame"
                    />
                  </div>
                );
              })()}
            </div>

            <div className="table-play-surface absolute inset-0 z-10">
              <div className="opponents-table absolute inset-0">
                {seatedOpponents.map(({ player, layout, seatIndex }) => (
                  <OpponentSeat
                    key={`cards-${player.id}`}
                    player={player}
                    layout={layout}
                    seatPosition={layout.seat}
                    layer="cards"
                    deckCount={deckCount}
                    isTurn={player.id === turnPlayerId}
                    revealCards={showAllCards}
                    blindMode={blindMode}
                    highlightRank={highlightRank ?? undefined}
                    compact={crowdedTable}
                    animateDeal={animateDeal}
                    dealKey={dealKey}
                    messages={messages}
                    revealOrder={seatIndex}
                  />
                ))}
              </div>

              <div
                className="table-center-bid absolute z-20 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${tableCenter.x}%`, top: `${tableCenter.y}%` }}
              >
                {renderCenterPot()}
              </div>

              <div
                className="table-player-hand absolute z-30"
                style={{
                  left: `${playerHandAnchor.x}%`,
                  top: `${playerHandAnchor.y}%`,
                  transform: "translate(-50%, -50%)",
                }}
              >
                {renderHand()}
              </div>
            </div>

            <div className="opponents-avatar-ring pointer-events-none">
              {me ? (
                <div
                  className={`table-local-seat ${isMyTurn ? "table-local-seat--turn" : ""} ${me.isBlind ? "seat-is-blind" : ""} ${me.isEliminated ? "opponent-seat-eliminated" : ""}`}
                  style={{ left: `${localSeat.x}%`, top: `${localSeat.y}%` }}
                >
                  <PlayerAvatar player={me} size="lg" isTurn={isMyTurn} />
                  <p className="table-local-name">{me.name}</p>
                </div>
              ) : null}
              {seatedOpponents.map(({ player, layout }) => (
                <OpponentSeat
                  key={`avatar-${player.id}`}
                  player={player}
                  layout={layout}
                  seatPosition={layout.seat}
                  layer="avatar"
                  deckCount={deckCount}
                  isTurn={player.id === turnPlayerId}
                  revealCards={showAllCards}
                  blindMode={blindMode}
                  compact={crowdedTable}
                  messages={messages}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <BidHistoryPanel
        open={showBidHistory}
        onClose={() => setShowBidHistory(false)}
        bids={bidHistory}
        roundNumber={room.roundNumber}
      />

      <div
        className={`game-dock game-dock-area game-dock-fixed ${isBiddingPhase ? "game-dock-compact" : compactDock ? "game-dock-compact" : ""} shrink-0 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1`}
      >
        {isMyTurn && isBiddingPhase && me && !me.isEliminated ? (
          <p className="your-turn-banner" role="status">{translate("yourTurnBanner")}</p>
        ) : null}
        {children ? <div className="game-dock-controls px-0.5">{children}</div> : null}
        {!isMyTurn && room.status === "playing" ? (
          <div className="dock-status" role="status">
            <p className="dock-status-label">
              {isBiddingPhase ? translate("turn") : phaseLabel}
            </p>
            <p className="dock-status-name">{isBiddingPhase ? turnName ?? "..." : ""}</p>
            {room.currentBid ? (
              <p className="dock-status-bid">
                {translate("currentBid")}: <b>{room.currentBid.count} × {room.currentBid.rank}</b>
                <span> — {room.currentBid.playerName}</span>
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
