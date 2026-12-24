"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GameSound, WAITING_VOLUME } from "@/audio/gameSound";
import type { Player } from "@/room/players";
import type { Wifi } from "@/room/wifi";
import { SantaStanding } from "./boulier/Santa";
import { ConfirmModal, type Confirmation } from "./ConfirmModal";
import { toggleFullscreen } from "./fullscreen";
import { Gift } from "./Gift";
import { Key } from "./Key";
import { Champion } from "./room/Champion";
import { EveningCard } from "./room/EveningCard";
import { JoinCode } from "./room/Lobby";
import { WifiScreen } from "./room/WifiScreen";
import { useLive } from "./room/useLive";
import { focusedByKeyboard, lastByPointer, markClicked, useGameSound, useKeys, useScreenAwake, useSoundChoices } from "./room/useHost";
import { Scene } from "./scene/Scene";

const GAMES = [
  { href: "/loto", title: "Le loto", paper: "red" },
  { href: "/blindtest", title: "Le blind test", paper: "green" },
  { href: "/quiz", title: "Le quiz", paper: "cream" },
] as const;

/** Names shown on the menu, the last ones to arrive. */
const NEWEST = 6;

/** First page: the games of the evening, one present each. */
export function Menu({ wifi }: { wifi: Wifi | null }) {
  const [sound] = useState(() => new GameSound());
  const awake = useGameSound(sound);
  // The guests arrive with the menu on screen, and nobody touches the computer.
  useScreenAwake();
  const { music, setMusic, muted, setMuted } = useSoundChoices(sound);
  useEffect(() => sound.background(music ? WAITING_VOLUME : 0), [sound, music]);
  const musicOn = awake && music;
  const toggleMusic = () => setMusic(!musicOn);
  const toggleMute = () => setMuted(!muted);
  const [champion, setChampion] = useState(false);
  const [showWifi, setShowWifi] = useState(false);
  // The button that opened the Champion or Wi-Fi screen gets the focus back, its ring only if it was reached with Tab.
  const back = useRef<{ screen: string; keyboard: boolean } | null>(null);
  const leave = (screen: string) => {
    back.current = { screen, keyboard: !lastByPointer() && focusedByKeyboard(document.activeElement) };
  };
  useEffect(() => {
    if (champion || showWifi || !back.current) return;
    const button = document.querySelector<HTMLElement>(`[data-return="${back.current.screen}"]`);
    if (button && !back.current.keyboard) markClicked(button);
    button?.focus();
    back.current = null;
  }, [champion, showWifi]);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const openChampion = () => {
    leave("champion");
    setChampion(true);
    sound.podium();
  };
  useKeys({ f: toggleFullscreen, n: toggleMusic, m: toggleMute, ...(wifi && { w: () => { leave("wifi"); setShowWifi(true); } }) }, confirmation !== null);
  // The guests sign up while they arrive: the first game starts at once.
  const { view } = useLive<{ players: { id: string; name: string }[]; evening: Player[] }>("/api/players/events");
  const players = view?.players ?? [], evening = view?.evening ?? [];
  const askReset = () => setConfirmation({
    title: "Remettre le classement à zéro\u00a0?",
    detail: "Les points de la soirée sont effacés, par exemple après l’essai. Les jeux en cours ne changent pas.",
    action: "Remettre à zéro",
    run: () => void fetch("/api/evening", { method: "DELETE" }),
  });

  return (
    <>
      <Scene open="win" lights="calm" flight={0} drawnCount={0} treeLit ball={null} />
      {champion ? <Champion ranking={evening} onClose={() => setChampion(false)} />
        : showWifi && wifi ? <WifiScreen wifi={wifi} onClose={() => setShowWifi(false)} /> : <main className="menu">
        <h1>La soirée de Noël</h1>
        <SantaStanding />
        <EveningCard ranking={evening} onChampion={openChampion} onReset={askReset} />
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
          {wifi && <button type="button" data-return="wifi" onClick={() => { leave("wifi"); setShowWifi(true); }}>Le Wi-Fi<Key name="W" /></button>}
          <button type="button" onClick={toggleMusic}>{musicOn ? "Couper la musique" : "Mettre la musique"}<Key name="N" /></button>
          <button type="button" aria-pressed={muted} onClick={toggleMute}>{muted ? "Remettre le son" : "Couper le son"}<Key name="M" /></button>
          <button type="button" onClick={toggleFullscreen}>Plein écran<Key name="F" /></button>
        </div>
      </main>}
      {confirmation && <ConfirmModal confirmation={confirmation} onClose={() => setConfirmation(null)} />}
    </>
  );
}
