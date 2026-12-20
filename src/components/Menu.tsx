"use client";

import Link from "next/link";
import { SantaStanding } from "./boulier/Santa";
import { toggleFullscreen } from "./fullscreen";
import { Gift } from "./Gift";
import { Scene } from "./scene/Scene";

const GAMES = [
  { href: "/loto", title: "Le loto", paper: "red" },
  { href: "/blindtest", title: "Le blind test", paper: "green" },
  { href: "/quiz", title: "Le quiz", paper: "cream" },
] as const;

/** First page: the games of the evening, one present each. */
export function Menu() {
  return (
    <>
      <Scene open="win" lights="calm" flight={0} drawnCount={0} treeLit ball={null} />
      <main className="menu">
        <h1>La soirée de Noël</h1>
        <SantaStanding />
        <nav>
          {GAMES.map(({ href, title, paper }) => (
            <Link key={href} href={href}>
              <svg viewBox="-130 -250 260 265" aria-hidden="true"><Gift w={210} h={165} paper={paper} /></svg>
              <strong>{title}</strong>
            </Link>
          ))}
        </nav>
        <button type="button" onClick={toggleFullscreen}>Plein écran</button>
      </main>
    </>
  );
}
