"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { WAITING_VOLUME } from "@/audio/gameSound";
import { QuizSound } from "@/audio/quizSound";
import { SECONDS, type HostOrder, type HostView } from "@/quiz/engine";
import { SantaStanding } from "../boulier/Santa";
import { ConfirmModal, type Confirmation } from "../ConfirmModal";
import { Key } from "../Key";
import { toggleFullscreen } from "../fullscreen";
import { counted, Lobby } from "../room/Lobby";
import { Podium } from "../room/Podium";
import { Ranking } from "../room/Ranking";
import { Choice, countChosen, Setup } from "../room/Setup";
import { useLive } from "../room/useLive";
import { useGameSound, useKeys, useScreenAwake, useSoundChoices } from "../room/useHost";
import { Scene } from "../scene/Scene";
import { Countdown } from "./Countdown";
import { OnFire } from "./OnFire";

type LiveView = HostView & { library: Record<string, number> };

/** Volume of the Christmas music under the questions. */
const THINKING = 0.18;
/** Everybody has answered: time to see one's own answer leave. */
const ALL_IN = 900;
const POINTS_STEP = 50;

const order = (action: HostOrder) =>
  void fetch("/api/quiz/host", { method: "POST", body: JSON.stringify(action) });

/** Big screen of the quiz. The state comes from the server of this computer, which also receives the answers. */
export function Quiz() {
  const { view, online } = useLive<LiveView>("/api/quiz/events");
  const [sound] = useState(() => new QuizSound());
  const awake = useGameSound(sound);
  useScreenAwake();
  const { music, setMusic, muted, setMuted } = useSoundChoices(sound);
  // The correction belongs to one answer: the next question closes it.
  const [editingAt, setEditingAt] = useState<number | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const before = useRef<HostView["phase"] | null>(null);

  const phase = view?.phase ?? null, index = view?.index ?? 0, voice = view?.question?.voice ?? null;
  const editing = phase === "reveal" && editingAt === index;
  const waitingRoom = phase === "lobby" || phase === "over", musicOn = awake && music;
  useEffect(() => sound.background(music ? (waitingRoom ? WAITING_VOLUME : THINKING) : 0), [sound, waitingRoom, music]);

  useEffect(() => {
    const previous = before.current;
    before.current = phase;
    if (phase !== "question") sound.stopReading();
    // Reloaded in the middle of a reading: the answers open now, since Santa will not read it again.
    if (previous === null) {
      if (phase === "question" && voice) order({ type: "listen", index });
      return;
    }
    // The answers open when Santa has finished: counted from when he really starts, or at once if he cannot.
    if (phase === "question") void sound.question(voice).then((result) => {
      if (result === "started") order({ type: "speaking", index });
      else if (result === "failed" && voice) order({ type: "listen", index });
    });
    if (phase === "reveal") sound.right();
    if (phase === "over") sound.podium();
  }, [phase, index, voice, sound]);
  const nextVoice = view?.nextVoice ?? null;
  useEffect(() => sound.preload(nextVoice), [sound, nextVoice]);

  const reveal = useCallback(() => order({ type: "reveal", index }), [index]);
  const listen = () => {
    sound.stopReading();
    order({ type: "listen", index });
  };
  const since = view?.since ?? 0, readingLeft = phase === "question" && view ? view.left - view.seconds * 1000 : 0;
  /** The question whose reading is over, by the time it appeared. */
  const [heard, setHeard] = useState<number | null>(null);
  useEffect(() => {
    if (readingLeft <= 0) return;
    const timer = setTimeout(() => setHeard(since), readingLeft);
    return () => clearTimeout(timer);
  }, [readingLeft, since]);
  const reading = readingLeft > 0 && heard !== since;
  const tick = useCallback((last: boolean) => sound.tick(last), [sound]);

  const present = view?.players.filter((player) => player.connected) ?? [];
  const answered = view?.players.filter((player) => player.answered).length ?? 0;
  const allIn = phase === "question" && present.length > 0 && present.every((player) => player.answered);
  useEffect(() => {
    if (!allIn) return;
    const timer = setTimeout(reveal, ALL_IN);
    return () => clearTimeout(timer);
  }, [allIn, reveal]);

  const available = view ? countChosen(view.library, view.genres) : 0;
  const toggleMusic = () => setMusic(!musicOn);
  const last = view !== null && index + 1 >= view.count;
  const canStart = view !== null && available > 0 && view.players.length > 0;
  // During the game a player leaves with their points: never on one stray press.
  const askRemove = (id: string) => {
    const name = view?.players.find((player) => player.id === id)?.name ?? "ce joueur";
    setConfirmation({ title: `Retirer ${name}\u00a0?`, detail: "Ses points du quiz sont perdus.", action: "Retirer", run: () => order({ type: "remove", id }) });
  };
  const start = () => {
    setEditingAt(null);
    return order({ type: "start" });
  };

  useKeys({
    f: toggleFullscreen,
    n: toggleMusic,
    m: () => setMuted(!muted),
    ...(waitingRoom && canStart && { enter: start }),
    ...(phase === "question" && (reading ? { enter: listen } : { " ": reveal })),
    // Space presses the « + » or « − » being corrected rather than moving on.
    ...(phase === "reveal" && !editing && { " ": () => order({ type: "next" }) }),
  }, confirmation !== null);

  return (
    <>
      <Scene open="win" lights={phase === "question" ? "running" : "calm"} flight={0} drawnCount={0} treeLit ball={null} />
      <main className="game quiz" data-phase={phase ?? undefined}>
        <header>
          <h1>Le quiz de Noël</h1>
          {view?.question && <p>
            {view.solution?.verdict && <em className="verdict" data-verdict={view.solution.verdict}>{view.solution.verdict === "all" ? "Tout le monde a trouvé\u00a0!" : "Personne n’a trouvé…"}</em>}
            {view.last && <em className="double">Points doublés&nbsp;!</em>}Question <strong>{index + 1}</strong> sur {view.count}
          </p>}
        </header>

        {view && phase === "lobby" && (
          <Lobby players={view.players} onRemove={(id) => order({ type: "remove", id })}>
            <Setup title="Thèmes" rounds={view.rounds} genres={view.genres} library={view.library} onChange={(setup) => order({ type: "setup", setup })}>
              <Choice title="Temps pour répondre" name="seconds" values={SECONDS} value={view.seconds} unit={"\u00a0s"}
                onChange={(seconds) => order({ type: "setup", setup: { seconds } })} />
            </Setup>
          </Lobby>
        )}

        {view?.question && (
          <div className="round">
            <div className="question" key={index}>
              <h2><span className="theme">{view.question.genre}</span>{view.question.text}</h2>
              <ol>
                {view.question.choices.map((choice, i) => (
                  <li key={choice} data-choice={i} data-right={view.solution ? view.solution.right === i : undefined}>
                    <b>{"ABCD"[i]}</b>
                    <span>{choice}</span>
                    {view.solution && <small>{view.solution.tally[i]}</small>}
                  </li>
                ))}
              </ol>
              <p className="note" data-shown={view.solution !== null}>{view.solution?.note}</p>
              {view.solution && (view.solution.fastest || view.solution.onFire) && <div className="highlights">
                {view.solution.fastest && <p className="fastest">
                  Le plus rapide&nbsp;: <b>{view.solution.fastest.name}</b>, {view.solution.fastest.seconds < 1 ? "en moins d’une seconde" : `${view.solution.fastest.seconds.toLocaleString("fr", { maximumFractionDigits: 1 })}\u00a0s`}
                </p>}
                {view.solution.onFire && <OnFire {...view.solution.onFire} />}
              </div>}
            </div>
            {phase === "question" ? (
              <aside>
                <Countdown key={`${index}-${view.since}`} left={view.left} seconds={view.seconds} reading={reading} onTick={tick} onEnd={reveal} />
                <p><strong>{answered}</strong>&nbsp;{answered > 1 ? "réponses" : "réponse"} sur {Math.max(present.length, answered)}</p>
                <SantaStanding />
              </aside>
            ) : (
              <Ranking players={view.players} editing={editing} step={POINTS_STEP}
                onScore={(id, by) => order({ type: "score", id, by })} onRemove={askRemove} />
            )}
          </div>
        )}

        {view && phase === "over" && <Podium players={view.players} />}

        <footer className="controls">
          {waitingRoom && view && (
            <button type="button" className="primary" disabled={!canStart} onClick={start}>
              {phase === "over" ? "Rejouer" : "Commencer"}<Key name="Entrée" />
            </button>
          )}
          {view && phase === "lobby" && <p>{counted(Math.min(view.rounds, available), "manche")}, parmi {counted(available, "question")}</p>}
          {phase === "question" && (reading
            ? <button key="listen" type="button" onClick={listen}>Passer la lecture<Key name="Entrée" /></button>
            : <button key="reveal" type="button" onClick={reveal}>Montrer la réponse<Key name="Espace" /></button>)}
          {phase === "reveal" && <button type="button" className="primary" onClick={() => order({ type: "next" })}>
            {last ? "Voir le podium" : "Question suivante"}{!editing && <Key name="Espace" />}
          </button>}
          {view && !online && <p className="warning">Connexion perdue avec le jeu…</p>}
          <div className="secondary">
            {phase === "reveal" && <button type="button" className="quiet" aria-pressed={editing} onClick={() => setEditingAt(editing ? null : index)}>{editing ? "Fermer la correction" : "Corriger ou retirer"}</button>}
            {!waitingRoom && <button type="button" className="quiet" onClick={() => setConfirmation({
              title: "Terminer le quiz\u00a0?", detail: "On passe au podium avec les points actuels.", action: "Voir le podium", run: () => order({ type: "finish" }),
            })}>Terminer</button>}
            {phase === "over" && <button type="button" className="quiet" onClick={() => order({ type: "lobby" })}>Changer les réglages</button>}
            <button type="button" className="quiet" aria-pressed={muted} onClick={() => setMuted(!muted)}>{muted ? "Remettre le son" : "Couper le son"}<Key name="M" /></button>
            <button type="button" className="quiet" onClick={toggleMusic}>{musicOn ? "Couper la musique" : "Mettre la musique"}<Key name="N" /></button>
            <button type="button" className="quiet" onClick={toggleFullscreen}>Plein écran<Key name="F" /></button>
            <Link className="quiet" href="/">Menu</Link>
          </div>
        </footer>
      </main>
      {confirmation && <ConfirmModal confirmation={confirmation} onClose={() => setConfirmation(null)} />}
    </>
  );
}
