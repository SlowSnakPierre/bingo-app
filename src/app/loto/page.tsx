import { connection } from "next/server";
import { readPrizes } from "@/game/settings";
import { Loto } from "./Loto";

/** The prizes are read here, on the host's computer, when the page is opened: never written into the scripts a phone could fetch. */
export default async function Page() {
  await connection();
  return <Loto prizes={readPrizes(process.env.PRIZES ?? process.env.NEXT_PUBLIC_PRIZES)} />;
}
