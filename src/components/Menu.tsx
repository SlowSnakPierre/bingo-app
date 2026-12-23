"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GameSound, WAITING_VOLUME } from "@/audio/gameSound";
import { SantaStanding } from "./boulier/Santa";
import { toggleFullscreen } from "./fullscreen";
import { Gift } from "./Gift";
import { Key } from "./Key";
import { JoinCode } from "./room/Lobby";
import { useLive } from "./room/useLive";
import { useGameSound, useKeys, useScreenAwake, useSoundChoices } from "./room/useHost";
import { Scene } from "./scene/Scene";

const GAMES = [
  { href: "/loto", title: "Le loto", paper: "red" },
  { href: "/blindtest", title: "Le blind test", paper: "green" },
  { href: "/quiz", title: "Le quiz", paper: "cream" },
] as const;

/** Names shown on the menu, the last ones to arrive. */
const NEWEST = 6;

/** First page: the games of the evening, one present each. */
export function Menu() {
  const [sound] = useState(() => new GameSound());
  const awake = useGameSound(sound);
  // The guests arrive with the menu on screen, and nobody touches the computer.
  useScreenAwake();
  const { music, setMusic, muted, setMuted } = useSoundChoices(sound);
  useEffect(() => sound.background(music ? WAITING_VOLUME : 0), [sound, music]);
  const musicOn = awake && music;
  const toggleMusic = () => setMusic(!musicOn);
  const toggleMute = () => setMuted(!muted);
  useKeys({ f: toggleFullscreen, n: toggleMusic, m: toggleMute }, false);
  // The guests sign up while they arrive: the first game starts at once.
  const { view } = useLive<{ players: { id: string; name: string }[] }>("/api/players/events");
  const players = view?.players ?? [];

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
        <aside className="menu-join">
          <JoinCode />
          <p className="menu-joined">
            {players.length === 0 ? "Inscrivez-vous en arrivant\u00a0!" : <>
              <strong>{players.length}</strong>&nbsp;{players.length > 1 ? "inscrits" : "inscrit"}&nbsp;:
              {players.slice(-NEWEST).map((player) => <b key={player.id}>{player.name}</b>)}
              {players.length > NEWEST && ` et ${players.length - NEWEST}\u00a0${players.length - NEWEST > 1 ? "autres" : "autre"}`}
            </>}
          </p>
        </aside>
        <div className="menu-buttons">
          <button type="button" onClick={toggleMusic}>{musicOn ? "Couper la musique" : "Mettre la musique"}<Key name="N" /></button>
          <button type="button" aria-pressed={muted} onClick={toggleMute}>{muted ? "Remettre le son" : "Couper le son"}<Key name="M" /></button>
          <button type="button" onClick={toggleFullscreen}>Plein écran<Key name="F" /></button>
        </div>
      </main>
    </>
  );
}
