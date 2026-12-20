"use client";

import dynamic from "next/dynamic";

// The name and the identity of the player live in the phone's storage.
const Phone = dynamic(() => import("@/components/phone/Phone").then((module) => module.Phone), { ssr: false });

export default function Page() {
  return <Phone />;
}
