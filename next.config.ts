import type { NextConfig } from "next";
import { SOUND_TYPE } from "./src/audio/fetchSound";

const config: NextConfig = {
  // The dev badge would sit on top of the draw button.
  devIndicators: false,
  // The phones of the blind test, on the home network, while working on it.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  // See fetchSound.
  rewrites: async () => [
    { source: "/sound/:folder(music|voice)/:name", destination: "/:folder/:name.mp3" },
    { source: "/sound/questions/:name", destination: "/questions/:name.ogg" },
  ],
  headers: async () => [{ source: "/sound/:path*", headers: [{ key: "Content-Type", value: SOUND_TYPE }] }],
};
export default config;
