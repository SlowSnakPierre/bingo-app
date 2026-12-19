/** Bauble colours, one per row of ten, shared by the drum and the big ball. */
const COLORS = [
  { fill: "#cf2734", ink: "#fffaf0", light: "#f2747c", shade: "#a51a28", deco: "#ffe3a3" },
  { fill: "#eeb02c", ink: "#3a1d00", light: "#ffe394", shade: "#cf8a14", deco: "#8a1522" },
  { fill: "#1f8250", ink: "#fffaf0", light: "#6cc795", shade: "#14613a", deco: "#ffe3a3" },
  { fill: "#f6ecd8", ink: "#7a1020", light: "#ffffff", shade: "#dcc7a0", deco: "#cf2734" },
] as const;

export const ballColor = (ball: number) =>
  COLORS[Math.floor((ball - 1) / 10) % COLORS.length]!;
