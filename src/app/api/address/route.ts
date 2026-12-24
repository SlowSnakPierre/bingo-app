import { execFile } from "node:child_process";
import { networkInterfaces, release } from "node:os";
import { promisify } from "node:util";

export const dynamic = "force-dynamic";

/** Port opened for the phones by `pnpm phones`, when the game runs inside WSL. */
const WINDOWS_PORT = 8080;

const ASK_WINDOWS = "(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' }).IPv4Address.IPAddress";

/** Address of this computer on the Wi-Fi, for the QR code; null when there is no network. */
export async function GET(request: Request): Promise<Response> {
  let ip: string | undefined, { port } = new URL(request.url);
  const wsl = release().includes("microsoft");
  // On Windows the first network card is often a virtual one (WSL, VPN): Windows tells which one has a gateway.
  if (wsl || process.platform === "win32") {
    if (wsl) port = String(WINDOWS_PORT);
    try {
      const { stdout } = await promisify(execFile)("powershell.exe", ["-NoProfile", "-Command", ASK_WINDOWS]);
      ip = stdout.trim().split(/\s+/)[0];
    } catch {
      // No way to ask Windows: in WSL, shown as "no network".
    }
  }
  // Elsewhere, or when Windows could not tell: the first address on a network.
  if (!ip && !wsl) ip = Object.values(networkInterfaces()).flat().find((net) => net && net.family === "IPv4" && !net.internal)?.address;
  return Response.json({ url: ip ? `http://${ip}:${port}/buzzer` : null });
}
