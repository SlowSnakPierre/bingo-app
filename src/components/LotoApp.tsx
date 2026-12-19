"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Sound } from "@/audio/sound";
import {
  currentDefinition, currentGame, currentTier, GAMES, isGameOver, newEvening, parseEvening, pickBall, reduce,
  remainingBalls, type TrackId,
} from "@/game/engine";
import { parseSettings, prizeKey, serializeSettings, TIER_LABELS, TRACK_LABELS, type Settings } from "@/game/settings";
import { Board } from "./Board";
import { Celebration, type Win } from "./Celebration";
import { CheckModal } from "./CheckModal";
import { ConfirmModal, type Confirmation } from "./ConfirmModal";
import { Controls, type Correction } from "./Controls";
import { CurrentBall } from "./CurrentBall";
import { SantaBoulier } from "./boulier/SantaBoulier";
import { Scene } from "./scene/Scene";
import { SettingsModal } from "./SettingsModal";
import { TieModal } from "./TieModal";
import { Tracks } from "./Tracks";
import { Welcome } from "./Welcome";

const EVENING_KEY = "loto.evening";
const SETTINGS_KEY = "loto.settings";

/** A press this soon after a ball, a dialog or the end of the automatic draw is a nervous one: no new ball. */
const CALM = 1000;

/** Breath between two numbers of a recall. */
const RECALL_GAP = 250;

const rollDuration = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ? 300 : 3800;

export default function LotoApp() {
  const [evening, dispatch] = useReducer(reduce, null, () =>
    parseEvening(localStorage.getItem(EVENING_KEY)) ?? newEvening());
  const [settings, setSettings] = useState(() => parseSettings(localStorage.getItem(SETTINGS_KEY)));
  const [sound] = useState(() => new Sound());
  const [started, setStarted] = useState(false);
  /** False until the browser lets the sound out: after a first click or key. */
  const [awake, setAwake] = useState(false);
  const [recordedCount, setRecordedCount] = useState(0);
  const [rolling, setRolling] = useState<{ ball: number; ms: number; phrase: boolean } | null>(null);
  /** Ball that came out of the drum last, as opposed to one found again after a correction or a reload. */
  const [revealed, setRevealed] = useState<number | null>(null);
  const [auto, setAuto] = useState(false);
  /** Place in the recall of the drawn balls, while it runs. */
  const [recallIndex, setRecallIndex] = useState<number | null>(null);
  const [modal, setModal] = useState<"check" | "tie" | "settings" | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [win, setWin] = useState<Win | null>(null);
  // Set at once, unlike the state: a double press cannot draw two balls.
  const busy = useRef(false);
  /** No ball by hand before this moment. */
  const calmUntil = useRef(0);
  /** Draws left before Santa says something again. */
  const drawsToPhrase = useRef(2);
  /** Santa congratulates once the fanfare is over, unless the host has already gone on. */
  const praise = useRef<ReturnType<typeof setTimeout>>(undefined);

  const { drawn } = currentGame(evening);
  const definition = currentDefinition(evening);
  const shown = useMemo(() => (rolling ? drawn.slice(0, -1) : drawn), [drawn, rolling]);
  const inDrum = useMemo(() => remainingBalls(shown), [shown]);
  // In increasing order, the easiest to follow on a card.
  const recallList = useMemo(() => shown.toSorted((a, b) => a - b), [shown]);
  const recalled = recallIndex === null ? null : recallList[recallIndex] ?? null;
  const overlay = !started || modal !== null || confirmation !== null || win !== null;
  const isEmpty = drawn.length > 0 && inDrum.length === 0;
  const isOver = isGameOver(evening);
  const nextGame = GAMES[evening.gameIndex + 1];
  const isNew = evening.games.every((game) => game.drawn.length === 0 && Object.values(game.won).every((won) => !won));

  useEffect(() => localStorage.setItem(EVENING_KEY, JSON.stringify(evening)), [evening]);
  useEffect(() => localStorage.setItem(SETTINGS_KEY, serializeSettings(settings)), [settings]);
  useEffect(() => {
    void sound.prepare(() => setAwake(true)).then(() => setRecordedCount(sound.recordedCount));
    const wake = () => sound.wake();
    // Once the press is over: the music button must not change its meaning halfway through.
    addEventListener("click", wake);
    addEventListener("keyup", wake);
    return () => {
      removeEventListener("click", wake);
      removeEventListener("keyup", wake);
    };
  }, [sound]);
  useEffect(() => sound.setMuted(settings.muted), [sound, settings.muted]);
  useEffect(() => sound.setMusicVolume(settings.music ? settings.musicVolume / 100 : 0),
    [sound, settings.music, settings.musicVolume]);

  // Nobody touches the computer during an automatic draw: the screen must stay on.
  useEffect(() => {
    const keepAwake = () => {
      // Refused on battery saver, for instance: the game goes on.
      if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").catch(() => undefined);
    };
    keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    return () => document.removeEventListener("visibilitychange", keepAwake);
  }, []);

  const changeSettings = useCallback(
    (change: Partial<Settings>) => setSettings((current) => ({ ...current, ...change })), []);

  /** Stops whatever runs by itself. */
  const settle = useCallback(() => {
    setAuto(false);
    setRecallIndex(null);
  }, []);

  const calmDown = useCallback(() => {
    calmUntil.current = performance.now() + CALM;
  }, []);
  useEffect(() => { if (!overlay) calmDown(); }, [overlay, calmDown]);

  const drawBall = useCallback(() => {
    if (busy.current || overlay || isOver || performance.now() < calmUntil.current) return;
    const ball = pickBall(drawn);
    if (ball === null) return;
    busy.current = true;
    const ms = rollDuration();
    setRecallIndex(null);
    dispatch({ type: "draw", ball });
    // Every two to four draws, at random: at each one, it would tire the room.
    drawsToPhrase.current -= 1;
    const phrase = ms > 1000 && drawsToPhrase.current <= 0;
    if (phrase) drawsToPhrase.current = 2 + Math.floor(Math.random() * 3);
    setRolling({ ball, ms, phrase });
    sound.stopSpeaking();
    sound.roll(ms / 1000, drawn.length, settings.effects);
  }, [drawn, overlay, isOver, sound, settings.effects]);

  // The reveal follows a timer, not the animation: a slow canvas never holds up the game.
  useEffect(() => {
    if (!rolling) return;
    // Here, once the recall has fallen silent: it would cut the phrase.
    if (rolling.phrase) sound.sayPhrase("roll");
    const timer = setTimeout(() => {
      busy.current = false;
      setRolling(null);
      setRevealed(rolling.ball);
      calmDown();
      sound.say(rolling.ball);
    }, rolling.ms);
    return () => clearTimeout(timer);
  }, [rolling, sound, calmDown]);

  const autoRunning = auto && !isEmpty && !isOver;
  useEffect(() => {
    if (!autoRunning || rolling || overlay) return;
    const timer = setTimeout(drawBall, settings.autoSeconds * 1000);
    return () => clearTimeout(timer);
  }, [autoRunning, rolling, overlay, drawBall, settings.autoSeconds]);

  const repeat = useCallback(() => {
    const last = shown.at(-1);
    if (last && !rolling && recallIndex === null) sound.say(last);
  }, [shown, rolling, recallIndex, sound]);

  const toggleRecall = useCallback(() => {
    if (busy.current || shown.length === 0) return;
    settle();
    if (recallIndex === null) {
      setRevealed(null);
      setRecallIndex(0);
    }
  }, [shown, recallIndex, settle]);

  useEffect(() => {
    if (recalled === null) return;
    let timer: ReturnType<typeof setTimeout>;
    sound.say(recalled, {
      short: true,
      onEnd: () => {
        timer = setTimeout(() => setRecallIndex((i) =>
          i === null || i + 1 >= recallList.length ? null : i + 1), RECALL_GAP);
      },
    });
    return () => {
      clearTimeout(timer);
      sound.stopSpeaking();
    };
  }, [recalled, recallList, sound]);

  const toggleAuto = useCallback(() => {
    setRecallIndex(null);
    setAuto(!autoRunning);
    if (autoRunning) calmDown();
    else drawBall();
  }, [autoRunning, calmDown, drawBall]);

  const openModal = useCallback((name: "check" | "tie" | "settings") => {
    // Asked while the drum turns, it opens when the ball lands.
    settle();
    setModal(name);
  }, [settle]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement) return;
      if (event.code === "Space") {
        // It presses the focused button of the welcome page or of a dialog.
        if (overlay) return;
        // Space always draws, even with the focus on another button (Enter presses that one).
        event.preventDefault();
        if (event.type !== "keydown" || event.repeat) return;
        // Somebody shouts « carton ! »: the first reflex stops the automatic draw, without one more ball.
        if (autoRunning) {
          settle();
          calmDown();
        } else drawBall();
        return;
      }
      if (event.type !== "keydown" || event.repeat) return;
      const actions: Record<string, () => void> = {
        ...(!overlay && { r: repeat, t: toggleRecall, a: toggleAuto, v: () => openModal("check"), d: () => openModal("tie") }),
        m: () => setSettings((current) => ({ ...current, muted: !current.muted })),
        n: () => setSettings((current) => ({ ...current, music: !current.music })),
        f: toggleFullscreen,
      };
      const action = actions[event.key.toLowerCase()];
      if (action) {
        event.preventDefault();
        action();
      }
    };
    addEventListener("keydown", onKey);
    addEventListener("keyup", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
    };
  }, [overlay, autoRunning, settle, calmDown, drawBall, repeat, toggleRecall, toggleAuto, openModal]);

  const declareWin = (track: TrackId) => {
    const tier = currentTier(evening, track);
    if (!tier || busy.current) return;
    settle();
    dispatch({ type: "win", track });
    setWin({
      title: TIER_LABELS[tier],
      group: TRACK_LABELS[track],
      prize: settings.prizes[prizeKey(definition.id, track, tier)] || null,
      undo: () => dispatch({ type: "undoWin", track }),
    });
    sound.stopSpeaking();
    sound.fanfare();
    praise.current = setTimeout(() => sound.sayPhrase("win"), 2600);
  };

  const ask = (next: Confirmation) => {
    settle();
    setConfirmation(next);
  };

  const selectGame = (index: number) => {
    const { drawn: balls, won } = evening.games[index]!;
    const { title } = GAMES[index]!;
    const open = () => {
      dispatch({ type: "selectGame", index });
      if (GAMES[index]!.lastCard && balls.length === 0) sound.sayPhrase("chinese");
    };
    settle();
    if (index === evening.gameIndex) return;
    if (balls.length > 0 || Object.values(won).some(Boolean)) open();
    // Opening a game shows its first prize: not by a slip of the mouse.
    else ask({ title: `Passer au ${title} ?`, detail: "Son premier lot va s’afficher à l’écran.", action: `Passer au ${title}`, run: open });
  };

  const askNewEvening = () => ask({
    title: "Tout remettre à zéro ?",
    detail: "Les boules et les gains de tous les lotos sont effacés. La liste des lots est gardée.",
    action: "Tout effacer",
    run: () => { dispatch({ type: "newEvening" }); setModal(null); },
  });
  const musicOn = awake && settings.music && !settings.muted;

  const corrections: Correction[] = [
    {
      label: shown.length > 0 ? `Annuler la boule ${shown.at(-1)}` : "Annuler la dernière boule",
      disabled: shown.length === 0,
      run: () => ask({
        title: `Annuler la boule ${drawn.at(-1)} ?`,
        detail: "Elle retourne dans le boulier et pourra ressortir.",
        action: "Annuler la boule",
        run: () => dispatch({ type: "undoDraw" }),
      }),
    },
    ...definition.tracks.map((track) => ({
      label: `Annuler le dernier gain (${TRACK_LABELS[track].toLowerCase()})`,
      disabled: !currentGame(evening).won[track],
      run: () => ask({
        title: "Annuler le dernier gain ?",
        detail: `${TRACK_LABELS[track]} : on rejoue pour ce lot.`,
        action: "Annuler le gain",
        run: () => dispatch({ type: "undoWin", track }),
      }),
    })),
    {
      label: `Recommencer « ${definition.title} »`,
      disabled: false,
      run: () => ask({
        title: `Recommencer « ${definition.title} » ?`,
        detail: "Ses boules et ses gains sont effacés. Les autres lotos ne changent pas.",
        action: "Recommencer",
        run: () => dispatch({ type: "restartGame" }),
      }),
    },
  ];

  return (
    <>
      <Scene open={started ? win && "win" : "welcome"} />
      {started && <main className="stage" inert={win !== null}>
        <header className="top">
          <h1>Le loto de Noël</h1>
          <nav aria-label="Partie en cours">
            {GAMES.map((game, i) => (
              <button key={game.id} type="button" disabled={rolling !== null}
                aria-pressed={i === evening.gameIndex}
                onClick={() => selectGame(i)}>
                {game.title}
              </button>
            ))}
          </nav>
        </header>

        <SantaBoulier onVoice={sound.onVoice} balls={inDrum} rollingBall={rolling?.ball ?? null} rollMs={rolling?.ms ?? 0} />
        <CurrentBall drawn={shown} rolling={rolling !== null} fresh={shown.at(-1) === revealed}
          recall={recallIndex === null || recalled === null ? null
            : { ball: recalled, place: recallIndex + 1, count: recallList.length }} />
        <Board drawn={shown} highlighted={rolling ? null : recalled ?? shown.at(-1) ?? null} />

        <Tracks evening={evening} settings={settings} disabled={rolling !== null} onWin={declareWin} />
        <Controls rolling={rolling !== null} isEmpty={isEmpty} checking={modal === "check"}
          next={isOver ? { title: nextGame?.title ?? null } : null} onNextGame={() => selectGame(evening.gameIndex + 1)} hasDrawn={shown.length > 0}
          auto={autoRunning} muted={settings.muted} music={settings.music} corrections={corrections}
          onDraw={drawBall} onToggleAuto={toggleAuto} onRepeat={repeat}
          recalling={recalled !== null} onToggleRecall={toggleRecall}
          onCheck={() => openModal("check")} onTie={() => openModal("tie")} onSettings={() => openModal("settings")}
          onToggleMusic={() => changeSettings({ music: !settings.music })}
          onToggleSound={() => changeSettings({ muted: !settings.muted })} onFullscreen={toggleFullscreen} />
      </main>}

      {!rolling && modal === "check" && <CheckModal drawn={drawn} lastCard={definition.lastCard ?? false}
        tracks={definition.tracks} won={currentGame(evening).won} onClose={() => setModal(null)} />}
      {!rolling && modal === "tie" && <TieModal onSay={(ball) => sound.say(ball, { short: true })} onClose={() => setModal(null)} />}
      {!rolling && modal === "settings" && (
        <SettingsModal settings={settings} recordedCount={recordedCount} onChange={changeSettings}
          onSay={(ball) => sound.say(ball)} onNextTrack={() => sound.nextTrack()} onClose={() => setModal(null)}
          onNewEvening={askNewEvening} />
      )}
      {confirmation && <ConfirmModal confirmation={confirmation} onClose={() => setConfirmation(null)} />}
      {win && <Celebration win={win} onVoice={sound.onVoice} onClose={() => { clearTimeout(praise.current); setWin(null); }} />}
      {!started && (
        <Welcome startLabel={drawn.length > 0 ? `Reprendre ${definition.title}` : "Commencer"}
          musicOn={musicOn} onStart={() => {
            setStarted(true);
            const last = drawn.at(-1);
            // The page may have closed before the last ball was said.
            if (last) sound.say(last);
            else sound.sayPhrase("start");
          }}
          onToggleMusic={() => changeSettings(musicOn ? { music: false } : { music: true, muted: false })}
          onNewEvening={isNew ? null : askNewEvening} />
      )}
    </>
  );
}

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else {
    void document.documentElement.requestFullscreen().then(() =>
      // Chrome and Edge: Escape then closes a dialog instead of leaving full screen (hold it to leave).
      (navigator as Navigator & { keyboard?: { lock(keys: string[]): Promise<void> } })
        .keyboard?.lock(["Escape"]));
  }
}
