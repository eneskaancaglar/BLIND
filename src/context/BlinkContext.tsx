"use client";

/**
 * Screen transitions as a blink: fleshy lids close over the whole screen, the
 * route changes behind them, then they flutter open on the new page.
 * The overlay lives in the root providers, so it survives client navigation.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { playSound } from "@/lib/sounds";

type BlinkPhase = "idle" | "closing" | "closed" | "opening";

type BlinkContextValue = {
  /** Close the eyes, run `action` (usually a navigation), open on the new screen. */
  blink: (action: () => void | Promise<void>) => void;
};

const BlinkContext = createContext<BlinkContextValue | null>(null);

const CLOSE_MS = 430;
const OPEN_MS = 900;
const MAX_WAIT_MS = 2500;

export function BlinkProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [phase, setPhase] = useState<BlinkPhase>("idle");
  const busyRef = useRef(false);
  const pathAtCloseRef = useRef<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const later = (fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  };

  const open = useCallback(() => {
    setPhase("opening");
    later(() => {
      setPhase("idle");
      busyRef.current = false;
    }, OPEN_MS);
  }, []);

  const blink = useCallback(
    (action: () => void | Promise<void>) => {
      if (busyRef.current) {
        void action();
        return;
      }
      busyRef.current = true;
      pathAtCloseRef.current = window.location.pathname;
      setPhase("closing");
      try {
        playSound("transition");
      } catch {
        // audio is optional
      }
      later(async () => {
        setPhase("closed");
        try {
          await action();
        } catch {
          open();
          return;
        }
        // if the route never changes (or already changed), don't stay blind forever
        later(() => {
          if (busyRef.current) open();
        }, MAX_WAIT_MS);
      }, CLOSE_MS);
    },
    [open]
  );

  // open the eyes once the new screen is in place
  useEffect(() => {
    if (phase !== "closed") return;
    if (pathAtCloseRef.current && pathname !== pathAtCloseRef.current) {
      later(open, 180);
    }
  }, [pathname, phase, open]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const value = useMemo(() => ({ blink }), [blink]);

  return (
    <BlinkContext.Provider value={value}>
      {children}
      {phase !== "idle" ? (
        <div className={`blink-overlay blink-overlay--${phase}`} aria-hidden>
          <div className="blink-lid blink-lid--top">
            <span className="blink-lashes" />
          </div>
          <div className="blink-lid blink-lid--bottom">
            <span className="blink-lashes" />
          </div>
        </div>
      ) : null}
    </BlinkContext.Provider>
  );
}

export function useBlink(): BlinkContextValue {
  const ctx = useContext(BlinkContext);
  // Outside the provider just run the action without the effect.
  return ctx ?? { blink: (action) => void action() };
}
