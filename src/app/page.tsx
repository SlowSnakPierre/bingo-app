"use client";

import dynamic from "next/dynamic";

// The game lives in the browser's storage: there is nothing to render on the server.
const LotoApp = dynamic(() => import("@/components/LotoApp"), { ssr: false });

export default function Page() {
  return <LotoApp />;
}
