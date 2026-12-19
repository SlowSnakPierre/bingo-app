import type { NextConfig } from "next";

const config: NextConfig = {
  // The dev badge would sit on top of the draw button.
  devIndicators: false,
  // The phones of the blind test, on the home network, while working on it.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
};
export default config;
