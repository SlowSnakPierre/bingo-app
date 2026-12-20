import type { Metadata } from "next";
import { Quiz } from "@/components/quiz/Quiz";

export const metadata: Metadata = { title: "Le quiz de Noël" };

export default function Page() {
  return <Quiz />;
}
