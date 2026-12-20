import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/bevan";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/800.css";
import "./globals.css";
import "./scene.css";
import "./board.css";
import "./current.css";
import "./tracks.css";
import "./controls.css";
import "./overlays.css";
import "./boulier.css";
import "./games.css";
import "./quiz.css";

export const metadata: Metadata = { title: "La soirée de Noël" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>;
}
