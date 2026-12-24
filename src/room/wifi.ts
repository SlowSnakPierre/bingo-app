/** The Wi-Fi of the evening, as the host wrote it in `.env.local`. */
export type Wifi = { name: string; password: string };

/** Both values given, or no Wi-Fi screen at all. */
export function readWifi(name: string | undefined, password: string | undefined): Wifi | null {
  return name && password ? { name, password } : null;
}

/** What a phone camera reads to join a Wi-Fi network: `\ ; , : "` are escaped, as the format asks. */
export function wifiCode({ name, password }: Wifi): string {
  const escape = (text: string) => text.replace(/[\\;,:"]/g, (sign) => `\\${sign}`);
  return `WIFI:T:WPA;S:${escape(name)};P:${escape(password)};;`;
}
