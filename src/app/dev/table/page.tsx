"use client";

/**
 * Development-only table preview: /dev/table?n=6&phase=revealed&turn=me
 * Renders the real GameTable with mock players so the layout can be checked
 * for every player count and screen size without touching Firebase rooms.
 */

import { notFound, useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { GameTable } from "@/components/GameTable";
import { BidControls } from "@/components/BidControls";
import type { Card, Player, Rank, Room, Suit } from "@/lib/types";

/** Deterministic deck so server and client render the same preview. */
function fixedDeck(): Card[] {
  const ranks: Array<Rank | "2"> = ["Q", "7", "2", "K", "3", "A", "Q", "9", "5", "J", "10", "4", "6", "8", "2"];
  const suits: Suit[] = ["S", "H", "D", "C"];
  return Array.from({ length: 40 }, (_, i) => ({ rank: ranks[(i * 7) % ranks.length], suit: suits[i % 4] }));
}

const NAMES = ["Sen", "Morgana", "Kuzgun", "Lilith", "Azrail", "Vesper", "Nyx", "Kassandra", "Hades", "Mora"];

function Preview() {
  const params = useSearchParams();
  const n = Math.min(10, Math.max(2, Number(params.get("n") ?? 6)));
  const phase = params.get("phase") === "revealed" ? "revealed" : "bidding";
  const turnMe = params.get("turn") === "me";

  const { room, players } = useMemo(() => {
    const deck = fixedDeck();
    const players: Player[] = NAMES.slice(0, n).map((name, i) => {
      const count = [3, 1, 4, 2, 6, 1, 5, 2, 3, 1][i];
      return {
        id: `p${i}`,
        name,
        avatarId: String((i % 8) + 1),
        isHost: i === 0,
        cards: deck.splice(0, count),
        cardCount: count,
        isBlind: i === 4,
        isEliminated: false,
        joinedAt: i,
      };
    });
    const room: Room = {
      code: "DEMO",
      hostId: "p0",
      status: "playing",
      phase,
      currentTurnIndex: 0,
      turnOrder: players.map((p) => p.id),
      currentBid: { count: 4, rank: "Q", playerId: "p1", playerName: "Morgana" },
      bidHistory: [],
      roundNumber: 3,
      deck: [],
      deckCount: 2,
      blindThreshold: 6,
      blindGetsCards: false,
      blindMode: "ORIGINAL_BLIND",
      winnerId: null,
      winnerName: null,
      lastLoserId: null,
      lastLoserName: null,
      revealResult:
        phase === "revealed"
          ? {
              actualCount: 3,
              openerId: "p0",
              openerName: "Sen",
              lastBidderId: "p1",
              lastBidderName: "Morgana",
              loserId: "p1",
              loserName: "Morgana",
              reason: "",
              blindRevivalId: null,
              blindRevivalName: null,
            }
          : null,
      createdAt: 0,
    };
    return { room, players };
  }, [n, phase]);

  const me = players[0];
  const opponents = players.slice(1);
  const turnPlayerId = turnMe ? "p0" : "p3";

  return (
    <GameTable
      room={room}
      roomCode="DEMO"
      me={me}
      opponents={opponents}
      playerId="p0"
      turnPlayerId={turnPlayerId}
      showAllCards={phase === "revealed"}
      highlightRank={phase === "revealed" ? "Q" : null}
      revealResult={room.revealResult}
      compactDock={turnMe}
      dealKey="demo"
    >
      {turnMe && phase === "bidding" ? (
        <BidControls
          currentBid={room.currentBid}
          activePlayerCount={n}
          deckCount={2}
          compact
          onBid={async () => {}}
          onOpen={async () => {}}
          canOpen
        />
      ) : null}
    </GameTable>
  );
}

export default function TablePreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Preview />
    </Suspense>
  );
}
