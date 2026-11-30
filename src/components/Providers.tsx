"use client";

import { LanguageProvider } from "@/context/LanguageContext";
import { SoundProvider } from "@/context/SoundContext";
import { BlinkProvider } from "@/context/BlinkContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <SoundProvider>
        <BlinkProvider>{children}</BlinkProvider>
      </SoundProvider>
    </LanguageProvider>
  );
}
