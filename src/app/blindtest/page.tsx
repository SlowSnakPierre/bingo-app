import type { Metadata } from "next";
import { BlindTest } from "@/components/blindtest/BlindTest";

export const metadata: Metadata = { title: "Le blind test de Noël" };

export default function Page() {
  return <BlindTest />;
}
