"use client";

import dynamic from "next/dynamic";

// The name and the identity of the player live in the phone's storage.
const Buzzer = dynamic(() => import("@/components/blindtest/Buzzer").then((module) => module.Buzzer), { ssr: false });

export default function Page() {
  return <Buzzer />;
}
