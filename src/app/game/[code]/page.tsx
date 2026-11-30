"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { GameBoard } from "@/components/GameBoard";
import { useBlink } from "@/context/BlinkContext";
import { clearStoredRoomCode, verifyRoomMembership } from "@/lib/roomService";

export default function GamePage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const roomCode = params.code?.toUpperCase() ?? "";
  const { blink } = useBlink();

  useEffect(() => {
    if (!roomCode) return;

    localStorage.setItem("blind_room_code", roomCode);

    void (async () => {
      const { room } = await verifyRoomMembership(roomCode);
      if (!room) {
        clearStoredRoomCode();
        router.replace("/");
      }
    })();
  }, [roomCode, router]);

  // back to the menu with a blink
  function handleLeave() {
    clearStoredRoomCode();
    blink(() => router.replace("/"));
  }

  return <GameBoard roomCode={roomCode} onLeave={handleLeave} />;
}
