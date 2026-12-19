export function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else {
    void document.documentElement.requestFullscreen().then(() =>
      // Chrome and Edge: Escape then closes a dialog instead of leaving full screen (hold it to leave).
      (navigator as Navigator & { keyboard?: { lock(keys: string[]): Promise<void> } })
        .keyboard?.lock(["Escape"]));
  }
}
