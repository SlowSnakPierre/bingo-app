import { renderSVG } from "uqr";
import { wifiCode, type Wifi } from "@/room/wifi";

/** Shown at the start of the evening: everybody joins the Wi-Fi of the games, by the code or by hand. */
export function WifiScreen({ wifi, onClose }: { wifi: Wifi; onClose: () => void }) {
  return (
    <main className="game wifi">
      <header><h1>Connectez-vous au Wi-Fi</h1></header>
      <div className="wifi-body">
        <section className="join">
          <div className="qr" dangerouslySetInnerHTML={{ __html: renderSVG(wifiCode(wifi), { border: 1, blackColor: "#1b2e58", whiteColor: "#fffdf7" }) }} />
          <p>Scannez avec l’appareil photo</p>
        </section>
        <section className="join wifi-by-hand">
          <h2>Ou à la main</h2>
          <dl>
            <dt>Réseau</dt><dd>{wifi.name}</dd>
            <dt>Mot de passe</dt><dd>{wifi.password}</dd>
          </dl>
          <p>Coupez vos données mobiles, puis scannez le code du jeu.</p>
        </section>
      </div>
      <footer className="controls">
        {/* No key: Escape would also leave full screen. */}
        <button type="button" onClick={onClose}>Retour au menu</button>
      </footer>
    </main>
  );
}
