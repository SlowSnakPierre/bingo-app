"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BlindTestSound } from "@/audio/blindTestSound";
import type { HostAction, HostView } from "@/blindtest/engine";
import { SantaStanding } from "../boulier/Santa";
import { ConfirmModal, type Confirmation } from "../ConfirmModal";
import { Fireworks } from "../Fireworks";
import { toggleFullscreen } from "../fullscreen";
import { Present } from "../Present";
import { Scene } from "../scene/Scene";
import { BURSTS } from "../show";
import { Lobby } from "./Lobby";
import { Ranking } from "./Ranking";
import { Setup } from "./Setup";
import { useLive } from "./useLive";

/** As many names as fit on two lines. */
const WAITING = 5;

type LiveView = HostView & { library: Record<string, number>; offline: boolean };

const order = (action: HostAction | { type: "start" }) =>
  fetch("/api/blindtest/host", { method: "POST", body: JSON.stringify(action) });

/** Big screen of the blind test. The state comes from the server of this computer, which also receives the buzzers. */
export function BlindTest() {
  const { view, online } = useLive<LiveView>("/api/blindtest/events");
  const [sound] = useState(() => new BlindTestSound());
  const [awake, setAwake] = useState(false);
  const [music, setMusic] = useState(true);
  const [editing, setEditing] = useState(false);
  const [problem, setProblem] = useState<"start" | "song" | null>(null);
  const [starting, setStarting] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const before = useRef<{ phase: HostView["phase"] | null; first: string | null }>({ phase: null, first: null });

  useEffect(() => {
    sound.prepare(() => setAwake(true));
    const wake = () => sound.wake();
    addEventListener("click", wake);
    addEventListener("keyup", wake);
    return () => {
      removeEventListener("click", wake);
      removeEventListener("keyup", wake);
      sound.close();
    };
  }, [sound]);

  const phase = view?.phase ?? null, index = view?.index ?? 0, count = view?.count ?? 0;
  const answering = view?.players.find((player) => player.id === view.queue[0]) ?? null;
  const first = answering?.id ?? null;
  const waiting = view?.queue.slice(1).flatMap((id) => view.players.find((player) => player.id === id)?.name ?? []) ?? [];
  const voice = answering ? answering.name.length * 3 + answering.name.charCodeAt(0) : 0;

  const waitingRoom = phase === "lobby" || phase === "over";
  useEffect(() => sound.background(waitingRoom && music), [sound, waitingRoom, music]);
  const musicOn = awake && music;

  const playSong = useCallback(async (place: number, total: number) => {
    setProblem((await sound.play(place, total)) ? null : "song");
  }, [sound]);

  useEffect(() => {
    const { phase: previous, first: previousFirst } = before.current;
    before.current = { phase, first };
    if (phase === "playing") {
      if (previous === "buzzed") sound.wrong();
      // The song comes back once the trombone is over.
      const timer = setTimeout(() => void playSong(index, count), previous === "buzzed" ? 1100 : 0);
      return () => clearTimeout(timer);
    }
    if (phase === "buzzed") {
      sound.pause();
      if (previous === "playing") sound.buzz(voice);
      // Wrong, and somebody else was waiting: their turn, without the song.
      if (previous === "buzzed" && previousFirst !== first) sound.wrong();
    }
    if (phase === "reveal") {
      if (previous === "buzzed") sound.right();
      const timer = setTimeout(() => void playSong(index, count), previous === "buzzed" ? 700 : 0);
      return () => clearTimeout(timer);
    }
    if (phase === "over" || phase === "lobby") sound.reset();
    if (phase === "over" && previous !== null) sound.podium();
  }, [phase, first, index, count, voice, sound, playSong]);

  const available = Object.entries(view?.library ?? {}).reduce((sum, [genre, songs]) => sum + (view?.genres?.includes(genre) ?? true ? songs : 0), 0);
  const canStart = available > 0 && (view?.players.length ?? 0) > 0 && !starting;
  const start = async () => {
    setStarting(true);
    const response = await order({ type: "start" }).catch(() => null);
    setStarting(false);
    setProblem(response?.ok ? null : "start");
  };

  useEffect(() => {
    if (confirmation) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const actions: Record<string, () => void> = {
        f: toggleFullscreen,
        ...(waitingRoom && { n: () => setMusic(!musicOn) }),
        ...(phase === "reveal" && { " ": () => order({ type: "next" }) }),
        ...(phase === "buzzed" && {
          "1": () => order({ type: "right", points: 1 }), "2": () => order({ type: "right", points: 2 }), "0": () => order({ type: "wrong" }),
        }),
      };
      const action = actions[event.key.toLowerCase()];
      // Space must not press the focused button as well.
      if (action || event.key === " ") event.preventDefault();
      action?.();
    };
    // A button is pressed by Space when the key comes back up.
    const onKeyUp = (event: KeyboardEvent) => { if (event.key === " ") event.preventDefault(); };
    addEventListener("keydown", onKey);
    addEventListener("keyup", onKeyUp);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKeyUp);
    };
  }, [phase, waitingRoom, musicOn, confirmation]);

  const winners = view?.players.slice(0, 3) ?? [];
  const last = view !== null && index + 1 >= view.count;

  return (
    <>
      <Scene open="win" lights={phase === "playing" ? "running" : "calm"} flight={0} drawnCount={0} treeLit ball={null} />
      <main className="blind" data-phase={phase ?? undefined}>
        <header>
          <h1>Le blind test de Noël</h1>
          {phase !== "lobby" && phase !== "over" && view && <p>{view.genre}<i>·</i>Manche <strong>{index + 1}</strong> sur {view.count}</p>}
        </header>

        {view && phase === "lobby" && <Lobby players={view.players} onRemove={(id) => void order({ type: "remove", id })}><Setup rounds={view.rounds} genres={view.genres} library={view.library} onOrder={(action) => void order(action)} /></Lobby>}

        {view && phase !== "lobby" && phase !== "over" && (
          <div className="round">
            <div className="round-stage">
              {phase === "playing" && <p className="call">Buzzez dès que vous reconnaissez&nbsp;!</p>}
              {phase === "buzzed" && answering && (
                <div className="answering" key={answering.id}>
                  <p>À toi de répondre</p>
                  <h2>{answering.name}</h2>
                  <svg viewBox="0 0 400 14" aria-hidden="true"><rect width="400" height="14" rx="7" fill="#0c1c3a" opacity="0.5" /><rect className="answer-time" width="400" height="14" rx="7" fill="#ffd45e" /></svg>
                  {waiting.length > 0 && <p className="waiting">Ensuite : {waiting.slice(0, WAITING).map((name) => <b key={name}>{name}</b>)}{waiting.length > WAITING && `+ ${waiting.length - WAITING}`}</p>}
                </div>
              )}
              {phase === "reveal" && <p className="call">{answering ? <>Bravo <strong>{answering.name}</strong>&nbsp;!</> : "C’était…"}</p>}
              <div className="round-scene">
                <div className="dancer"><SantaStanding /></div>
                <div className="notes" aria-hidden="true">{["♪", "♫", "♪", "♬", "♫"].map((note, i) => <i key={i} style={{ "--i": i }}>{note}</i>)}</div>
                {view.answer
                  ? <Present key="open" opening={0.15}>{view.answer.title}{view.answer.artist && <small>{view.answer.artist}</small>}</Present>
                  : <Present key={index} opening={0} />}
              </div>
            </div>
            <Ranking players={view.players} editing={editing} onOrder={(action) => void order(action)} />
          </div>
        )}

        {view && phase === "over" && (
          <div className="podium">
            <Fireworks bursts={BURSTS} />
            {[1, 0, 2].map((place) => {
              const player = winners[place];
              if (!player) return null;
              // Players level on points stand on the same step.
              const rank = 1 + winners.filter((other) => other.score > player.score).length;
              return (
                <section key={player.id} data-place={rank}>
                  <header><h2>{player.name}</h2><p>{player.score} {player.score > 1 ? "points" : "point"}</p></header>
                  <div>{rank}</div>
                </section>
              );
            })}
          </div>
        )}

        <footer className="controls">
          {(phase === "lobby" || phase === "over") && (
            <button type="button" className="primary" disabled={!canStart} onClick={() => void start()}>
              {starting ? "C’est parti…" : phase === "over" ? "Rejouer" : "Commencer"}
            </button>
          )}
          {phase === "lobby" && <p>{Math.min(view?.rounds ?? 0, available)} manches, parmi {available} chansons{view?.offline && ", sans Internet"}</p>}
          {phase === "playing" && <button type="button" onClick={() => order({ type: "reveal" })}>Personne ne trouve</button>}
          {phase === "buzzed" && <>
            <button type="button" className="primary" onClick={() => order({ type: "right", points: 1 })}>Bonne réponse, 1 point</button>
            <button type="button" className="primary" onClick={() => order({ type: "right", points: 2 })}>Titre et artiste, 2 points</button>
            <button type="button" onClick={() => order({ type: "wrong" })}>Raté</button>
          </>}
          {phase === "reveal" && <button type="button" className="primary" onClick={() => order({ type: "next" })}>{last ? "Voir le podium" : "Chanson suivante"}</button>}
          {problem === "start" && (phase === "lobby" || phase === "over") && <p className="warning">Pas d’Internet : les chansons n’arrivent pas.</p>}
          {problem === "song" && phase === "playing" && <p className="warning">
            Cette chanson n’arrive pas. <button type="button" onClick={() => void playSong(index, count)}>Réessayer</button>
          </p>}
          {view && !online && <p className="warning">Connexion perdue avec le jeu…</p>}
          {!awake && phase === "playing" && <p className="warning">Cliquez n’importe où pour remettre le son.</p>}
          <div className="secondary">
            {phase !== "lobby" && phase !== "over" && <>
              <button type="button" className="quiet" aria-pressed={editing} onClick={() => setEditing(!editing)}>{editing ? "Fermer la correction" : "Corriger ou retirer"}</button>
              <button type="button" className="quiet" onClick={() => setConfirmation({
                title: "Terminer le blind test ?", detail: "On passe au podium avec les points actuels.", action: "Voir le podium", run: () => order({ type: "finish" }),
              })}>Terminer</button>
            </>}
            {phase === "over" && <button type="button" className="quiet" onClick={() => order({ type: "lobby" })}>Changer les réglages</button>}
            {waitingRoom && <button type="button" className="quiet" onClick={() => setMusic(!musicOn)}>{musicOn ? "Couper la musique" : "Mettre la musique"}</button>}
            <button type="button" className="quiet" onClick={toggleFullscreen}>Plein écran</button>
            <Link className="quiet" href="/">Menu</Link>
          </div>
        </footer>
      </main>
      {confirmation && <ConfirmModal confirmation={confirmation} onClose={() => setConfirmation(null)} />}
    </>
  );
}
