"use client";

import dynamic from "next/dynamic";
import type { Prizes } from "@/game/settings";

// The game lives in the browser's storage: there is nothing to render on the server.
const LotoApp = dynamic(() => import("@/components/LotoApp"), { ssr: false });

export function Loto({ prizes }: { prizes: Prizes }) {
  return <LotoApp prizes={prizes} />;
}
