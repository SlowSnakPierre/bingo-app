import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Buzzer" };
// Quick presses must not zoom the page.
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false, themeColor: "#081430" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
