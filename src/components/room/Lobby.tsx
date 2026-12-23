import { useEffect, useState, type ReactNode } from "react";
import { renderSVG } from "uqr";
import type { Player } from "@/room/players";

/** The code to scan and the address to type, to join from a phone. */
export function JoinCode() {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    void fetch("/api/address").then((response) => response.json())
      .then((answer: { url: string | null }) => setUrl(answer.url), () => setUrl(null));
  }, []);
  return (
    <section className="join">
      <h2>Prenez vos téléphones&nbsp;!</h2>
      {url ? (
        <>
          <div className="qr" dangerouslySetInnerHTML={{ __html: renderSVG(url, { border: 1, blackColor: "#1b2e58", whiteColor: "#fffdf7" }) }} />
          <p>Même Wi-Fi que l’ordinateur, puis scannez le code<br />ou tapez <strong>{url.replace("http://", "").replace("/buzzer", "")}</strong></p>
        </>
      ) : <p className="qr-wait">{url === null ? "L’ordinateur n’est pas connecté au Wi-Fi." : "Recherche du Wi-Fi…"}</p>}
    </section>
  );
}

/** How to join, and the names as they come in. */
export function Lobby({ players, onRemove, children }: { players: readonly (Player & { connected: boolean })[]; onRemove: (id: string) => void; children: ReactNode }) {
  return (
    <div className="lobby">
      <JoinCode />
      <div className="lobby-side">
      {children}
      <section className="joined" aria-label="Joueurs" data-many={players.length > 12}>
        <h2>{players.length === 0 ? "Qui joue\u00a0?" : `${players.length} ${players.length === 1 ? "joueur" : "joueurs"}`}</h2>
        <ul>{players.map((player) => <li key={player.id} data-away={!player.connected}>{player.name}<button type="button" aria-label={`Retirer ${player.name} du jeu`} onClick={() => onRemove(player.id)}>×</button></li>)}</ul>
      </section>
      </div>
    </div>
  );
}
