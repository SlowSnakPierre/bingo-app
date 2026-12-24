"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BlindTestSound } from "@/audio/blindTestSound";
import { WAITING_VOLUME } from "@/audio/gameSound";
import type { HostOrder, HostView } from "@/blindtest/engine";
import { SECONDS } from "@/blindtest/seconds";
import { SantaStanding } from "../boulier/Santa";
import { ConfirmModal, type Confirmation } from "../ConfirmModal";
import { toggleFullscreen } from "../fullscreen";
import { Key } from "../Key";
import { Present } from "../Present";
import { duration } from "../room/duration";
import { counted, Lobby } from "../room/Lobby";
import { Podium } from "../room/Podium";
import { Ranking } from "../room/Ranking";
import { Choice, countChosen, Setup } from "../room/Setup";
import { useGameSound, useKeys, useScreenAwake, useSoundChoices } from "../room/useHost";
import { useLive } from "../room/useLive";
import { Scene } from "../scene/Scene";

/** As many names as fit on two lines. */
const WAITING = 5;
/** Answers kept on screen. */
const TRIES = 4;

type LiveView = HostView & { library: Record<string, number>; offline: boolean };

const order = (action: HostOrder) =>
  fetch("/api/blindtest/host", { method: "POST", body: JSON.stringify(action) });

/** Big screen of the blind test. The state comes from the server of this computer, which also receives the buzzers. */
export function BlindTest() {
  const { view, online } = useLive<LiveView>("/api/blindtest/events");
  const [sound] = useState(() => new BlindTestSound());
  const awake = useGameSound(sound);
  useScreenAwake();
  const { music, setMusic, muted, setMuted } = useSoundChoices(sound);
  // The correction belongs to one song: the next one closes it.
  const [editingAt, setEditingAt] = useState<number | null>(null);
  const [problem, setProblem] = useState<"start" | "song" | null>(null);
  const [starting, setStarting] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const before = useRef<{ phase: HostView["phase"] | null; first: string | null }>({ phase: null, first: null });

  const phase = view?.phase ?? null, index = view?.index ?? 0, count = view?.count ?? 0;
  const editing = phase !== "lobby" && phase !== "over" && editingAt === index;
  const answering = view?.players.find((player) => player.id === view.queue[0]) ?? null;
  const first = answering?.id ?? null;
  const waiting = view?.queue.slice(1).flatMap((id) => view.players.find((player) => player.id === id)?.name ?? []) ?? [];
  const voice = answering ? answering.name.length * 3 + answering.name.charCodeAt(0) : 0;

  const waitingRoom = phase === "lobby" || phase === "over";
  useEffect(() => sound.background(waitingRoom && music ? WAITING_VOLUME : 0), [sound, waitingRoom, music]);
  const musicOn = awake && music;

  const playSong = useCallback(async (place: number, total: number) => {
    const played = await sound.play(place, total);
    setProblem(played ? null : "song");
    // Heard from now on: the server times the buzzers from here, and ignores it when the song is not on.
    if (played) void order({ type: "playing", index: place });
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

  // Nobody keeps the room waiting.
  const seconds = view?.seconds ?? 0;
  useEffect(() => {
    if (phase !== "buzzed" || first === null) return;
    const timer = setTimeout(() => void order({ type: "pass", id: first }), seconds * 1000);
    return () => clearTimeout(timer);
  }, [phase, first, seconds]);

  const available = view ? countChosen(view.library, view.genres) : 0;
  const canStart = available > 0 && (view?.players.length ?? 0) > 0 && !starting;
  // During the game a player leaves with their points: never on one stray press.
  const askRemove = (id: string) => {
    const name = view?.players.find((player) => player.id === id)?.name ?? "ce joueur";
    setConfirmation({ title: `Retirer ${name}\u00a0?`, detail: "Ses points du blind test sont perdus.", action: "Retirer", run: () => void order({ type: "remove", id }) });
  };
  const start = async () => {
    setEditingAt(null);
    setStarting(true);
    const response = await order({ type: "start" }).catch(() => null);
    setStarting(false);
    setProblem(response?.ok ? null : "start");
  };

  useKeys({
    f: toggleFullscreen,
    ...(waitingRoom && { n: () => setMusic(!musicOn) }),
    m: () => setMuted(!muted),
    ...(waitingRoom && canStart && { enter: () => void start() }),
    // Space presses the « + » or « − » being corrected rather than moving on.
    ...(phase === "reveal" && !editing && { " ": () => void order({ type: "next" }) }),
  }, confirmation !== null);

  const tries = view?.tries.slice(-TRIES) ?? [], won = view?.tries.find((one) => one.id === first)?.points ?? 0;
  const last = view !== null && index + 1 >= view.count;

  return (
    <>
      <Scene open="win" lights={phase === "playing" ? "running" : "calm"} flight={0} drawnCount={0} treeLit ball={null} />
      <main className="game" data-phase={phase ?? undefined}>
        <header>
          <h1>Le blind test de Noël</h1>
          {phase !== "lobby" && phase !== "over" && view && <p>Manche <strong>{index + 1}</strong> sur {view.count}</p>}
        </header>

        {view && phase === "lobby" && <Lobby players={view.players} onRemove={(id) => void order({ type: "remove", id })}>
          <Setup title="Genres" rounds={view.rounds} genres={view.genres} library={view.library} onChange={(setup) => void order({ type: "setup", setup })}>
            <Choice title="Temps pour répondre" name="seconds" values={SECONDS} value={view.seconds} unit={"\u00a0s"}
              onChange={(value) => void order({ type: "setup", setup: { seconds: value } })} />
          </Setup>
        </Lobby>}

        {view && phase !== "lobby" && phase !== "over" && (
          <div className="round">
            <div className="round-stage">
              {view.genre && <p className="theme">{view.genre}</p>}
              {phase === "playing" && <p className="call">Buzzez dès que vous reconnaissez&nbsp;!</p>}
              {phase === "buzzed" && answering && (
                <div className="answering" key={answering.id}>
                  <p>Réponse sur son téléphone</p>
                  <h2>{answering.name}</h2>
                  <svg viewBox="0 0 400 14" aria-hidden="true"><rect width="400" height="14" rx="7" fill="#0c1c3a" opacity="0.5" /><rect className="answer-time" style={{ animationDuration: `${seconds}s` }} width="400" height="14" rx="7" fill="#ffd45e" /></svg>
                  {waiting.length > 0 && <p className="waiting">Ensuite&nbsp;: {waiting.slice(0, WAITING).map((name) => <b key={name}>{name}</b>)}{waiting.length > WAITING && ` et ${waiting.length - WAITING}\u00a0${waiting.length - WAITING > 1 ? "autres" : "autre"}`}</p>}
                </div>
              )}
              {phase === "reveal" && <p className="call">{answering ? <>Bravo <strong>{answering.name}</strong>, {won}&nbsp;{won > 1 ? "points" : "point"}&nbsp;!</> : "C’était…"}</p>}
              {phase === "reveal" && answering && view.buzzed !== null && <p className="fastest">Buzzé en <b>{duration(view.buzzed)}</b></p>}
              {tries.length > 0 && <ul className="tries">{tries.map(({ id, name, text, points }) => (
                <li key={id} data-right={points > 0}>
                  <b>{name}</b> «&nbsp;{text}&nbsp;»
                  {points === 0 && <span className="accept">
                    Accepter quand même&nbsp;:
                    <button type="button" onClick={() => void order({ type: "accept", id, points: 1 })}>1&nbsp;point</button>
                    <button type="button" onClick={() => void order({ type: "accept", id, points: 2 })}>2&nbsp;points</button>
                  </span>}
                </li>
              ))}</ul>}
              <div className="round-scene">
                <div className="dancer"><SantaStanding /></div>
                <div className="notes" aria-hidden="true">{["♪", "♫", "♪", "♬", "♫"].map((note, i) => <i key={i} style={{ "--i": i }}>{note}</i>)}</div>
                {view.answer
                  ? <Present key="open" opening={0.15}>{view.answer.title}{view.answer.artist && <small>{view.answer.artist}</small>}</Present>
                  : <Present key={index} opening={0} />}
              </div>
            </div>
            <Ranking players={view.players} editing={editing} step={1}
              onScore={(id, by) => void order({ type: "score", id, by })} onRemove={askRemove} />
          </div>
        )}

        {view && phase === "over" && <Podium players={view.players} highlight={view.fastest && <>
          Le buzzer le plus rapide&nbsp;: <b>{view.fastest.name}</b>, {duration(view.fastest.seconds)}
        </>} />}

        <footer className="controls">
          {(phase === "lobby" || phase === "over") && (
            <button type="button" className="primary" disabled={!canStart} onClick={() => void start()}>
              {starting ? "C’est parti…" : phase === "over" ? "Rejouer" : "Commencer"}<Key name="Entrée" />
            </button>
          )}
          {phase === "lobby" && <p>{counted(Math.min(view?.rounds ?? 0, available), "manche")}, parmi {counted(available, "chanson")}{view?.offline && ", sans Internet"}</p>}
          {phase === "playing" && <button type="button" onClick={() => order({ type: "reveal" })}>Personne ne trouve</button>}
          {phase === "buzzed" && first && <button type="button" onClick={() => order({ type: "pass", id: first })}>Passer son tour</button>}
          {phase === "reveal" && <button type="button" className="primary" onClick={() => order({ type: "next" })}>{last ? "Voir le podium" : "Chanson suivante"}{!editing && <Key name="Espace" />}</button>}
          {problem === "start" && (phase === "lobby" || phase === "over") && <p className="warning">Pas d’Internet&nbsp;: les chansons n’arrivent pas.</p>}
          {problem === "song" && phase === "playing" && <p className="warning">
            Cette chanson n’arrive pas. <button type="button" onClick={() => void playSong(index, count)}>Réessayer</button>
          </p>}
          {view && !online && <p className="warning">Connexion perdue avec le jeu…</p>}
          {!awake && phase === "playing" && <p className="warning">Cliquez n’importe où pour remettre le son.</p>}
          <div className="secondary">
            {phase !== "lobby" && phase !== "over" && <>
              <button type="button" className="quiet" aria-pressed={editing} onClick={() => setEditingAt(editing ? null : index)}>{editing ? "Fermer la correction" : "Corriger ou retirer"}</button>
              <button type="button" className="quiet" onClick={() => setConfirmation({
                title: "Terminer le blind test\u00a0?", detail: "On passe au podium avec les points actuels.", action: "Voir le podium", run: () => order({ type: "finish" }),
              })}>Terminer</button>
            </>}
            {phase === "over" && <button type="button" className="quiet" onClick={() => order({ type: "lobby" })}>Changer les réglages</button>}
            <button type="button" className="quiet" aria-pressed={muted} onClick={() => setMuted(!muted)}>{muted ? "Remettre le son" : "Couper le son"}<Key name="M" /></button>
            {waitingRoom && <button type="button" className="quiet" onClick={() => setMusic(!musicOn)}>{musicOn ? "Couper la musique" : "Mettre la musique"}<Key name="N" /></button>}
            <button type="button" className="quiet" onClick={toggleFullscreen}>Plein écran<Key name="F" /></button>
            <Link className="quiet" href="/">Menu</Link>
          </div>
        </footer>
      </main>
      {confirmation && <ConfirmModal confirmation={confirmation} onClose={() => setConfirmation(null)} />}
    </>
  );
}
