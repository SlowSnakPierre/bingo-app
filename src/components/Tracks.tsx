import { currentDefinition, currentGame, type EveningState, type TrackId } from "@/game/engine";
import { prizeKey, TIER_LABELS, TRACK_LABELS, type Settings } from "@/game/settings";

interface Props {
  evening: EveningState;
  settings: Settings;
  disabled: boolean;
  onWin: (track: TrackId) => void;
}

/** Where each group stands, as gift tags tied on a ribbon. A prize stays secret until it is played for. */
export function Tracks({ evening, settings, disabled, onWin }: Props) {
  const { id, tracks, tiers, lastCard } = currentDefinition(evening);
  return (
    <div className="tracks">
      {tracks.map((track) => {
        const won = currentGame(evening).won[track] ?? 0;
        return (
          <section key={track} aria-label={TRACK_LABELS[track]}>
            <h2>{TRACK_LABELS[track]}</h2>
            <ol>
              {tiers.map((tier, i) => {
                const status = i < won ? "won" : i === won ? "playing" : "next";
                return (
                  <li key={tier} data-status={status} aria-current={status === "playing" ? "step" : undefined}>
                    <div>
                      <strong>{TIER_LABELS[tier]}</strong>
                      {status !== "next" && <span>{settings.prizes[prizeKey(id, track, tier)]}</span>}
                    </div>
                    {status === "won" && <em>Gagné</em>}
                    {status === "playing" && (
                      <button type="button" disabled={disabled} onClick={() => onWin(track)}>Valider</button>
                    )}
                  </li>
                );
              })}
            </ol>
            {lastCard && <p>Un de vos numéros sort&nbsp;? On ramasse votre carton. Le dernier en jeu gagne&nbsp;!</p>}
          </section>
        );
      })}
    </div>
  );
}
