"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  isSoundEnabled,
  playSound,
  resumeAudio,
  setSoundEnabled,
  startAmbience,
  stopAmbience,
  type SoundName,
} from "@/lib/sounds";

type SoundContextValue = {
  enabled: boolean;
  setEnabled: (value: boolean) => void;
  play: (name: SoundName) => void;
};

const SoundContext = createContext<SoundContextValue | null>(null);

export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(true);

  useEffect(() => {
    setEnabledState(isSoundEnabled());
  }, []);

  // Browsers keep audio suspended until a gesture; wake it (and the ambience) on first touch.
  useEffect(() => {
    if (!enabled) {
      stopAmbience();
      return;
    }
    const wake = () => {
      resumeAudio();
      startAmbience();
    };
    window.addEventListener("pointerdown", wake, { once: true });
    window.addEventListener("keydown", wake, { once: true });
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [enabled]);

  const setEnabled = useCallback((value: boolean) => {
    setEnabledState(value);
    setSoundEnabled(value);
    if (value) {
      resumeAudio();
      startAmbience();
    }
  }, []);

  const play = useCallback(
    (name: SoundName) => {
      if (!enabled) return;
      resumeAudio();
      playSound(name);
    },
    [enabled]
  );

  const value = useMemo(() => ({ enabled, setEnabled, play }), [enabled, setEnabled, play]);

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSound() {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    throw new Error("useSound must be used within SoundProvider");
  }
  return ctx;
}
