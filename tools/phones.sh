#!/usr/bin/env bash
# Lets the phones of the same Wi-Fi reach the game, which runs inside WSL: to be run once on the computer.
#   pnpm phones        opens port 8080 of Windows and sends it to the game
#   pnpm phones off    closes it again
set -euo pipefail
rule="Soiree de Noel"
if [ "${1:-on}" = off ]; then
  orders="netsh interface portproxy delete v4tov4 listenaddress=0.0.0.0 listenport=8080; Remove-NetFirewallRule -DisplayName '$rule'"
else
  orders="netsh interface portproxy add v4tov4 listenaddress=0.0.0.0 listenport=8080 connectaddress=127.0.0.1 connectport=3000
Remove-NetFirewallRule -DisplayName '$rule' -ErrorAction SilentlyContinue
New-NetFirewallRule -DisplayName '$rule' -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8080 -RemoteAddress LocalSubnet"
fi
encoded=$(printf '%s' "$orders" | iconv -t UTF-16LE | base64 -w0)
echo "Windows va demander une autorisation : réponds Oui."
powershell.exe -NoProfile -Command "Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile','-EncodedCommand','$encoded'"
powershell.exe -NoProfile -Command "netsh interface portproxy show v4tov4"
