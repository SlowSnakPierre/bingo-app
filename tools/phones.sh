#!/usr/bin/env bash
# Lets the phones of the same Wi-Fi reach the game, which runs inside WSL.
#   pnpm phones         opens port 8080 of Windows and sends it to the game
#   pnpm phones check   changes nothing, tells what works and what does not
#   pnpm phones off     closes it again
set -uo pipefail
game=3000 door=8080 rule="Soiree de Noel"

if ! command -v powershell.exe >/dev/null; then
  echo "Le jeu ne tourne pas dans WSL : les téléphones y accèdent directement, il n'y a rien à ouvrir."
  exit 0
fi

ask() { powershell.exe -NoProfile -Command "$1" 2>/dev/null | tr -d '\r'; }
# Any answer will do, even an error page: what counts is that Windows gets through.
reaches() { curl.exe -s -g -m 4 -o NUL "http://$1/buzzer" 2>/dev/null; }

as_admin() {
  local encoded
  encoded=$(printf '%s' "$1" | iconv -t UTF-16LE | base64 -w0)
  echo "Windows va demander une autorisation : réponds Oui."
  powershell.exe -NoProfile -Command "try { Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ErrorAction Stop -ArgumentList '-NoProfile','-EncodedCommand','$encoded' } catch { exit 1 }" \
    || { echo "Autorisation refusée : rien n'a été changé."; exit 1; }
}

close="netsh interface portproxy delete v4tov4 listenaddress=0.0.0.0 listenport=$door
netsh interface portproxy delete v4tov6 listenaddress=0.0.0.0 listenport=$door
Remove-NetFirewallRule -DisplayName '$rule' -ErrorAction SilentlyContinue"

if [ "${1:-on}" = off ]; then
  as_admin "$close"
  echo "L'accès des téléphones est fermé."
  exit 0
fi

# The game may not be running yet: something must answer in its place during the tests.
if ! curl -s -m 2 -o /dev/null "http://127.0.0.1:$game/buzzer"; then
  node -e "require('http').createServer((_, answer) => answer.end('ok')).listen($game)" &
  stand_in=$!
  trap 'kill $stand_in 2>/dev/null' EXIT
  sleep 2
fi

# Depending on the computer, Windows does not reach WSL by the same address.
target=""
for address in 127.0.0.1 ::1 $(hostname -I); do
  case $address in *:*) shown="[$address]" ;; *) shown=$address ;; esac
  if reaches "$shown:$game"; then
    echo "✓ Windows atteint le jeu par $shown"
    target=${target:-$address}
  else
    echo "✗ Windows n'atteint pas le jeu par $shown"
  fi
done
if [ -z "$target" ]; then
  echo "Windows n'atteint le jeu par aucun chemin. Dans PowerShell, lance « wsl --shutdown », rouvre WSL et recommence."
  exit 1
fi

if [ "${1:-on}" != check ]; then
  case $target in *:*) kind=v4tov6 ;; *) kind=v4tov4 ;; esac
  as_admin "$close
Set-Service iphlpsvc -StartupType Automatic
Start-Service iphlpsvc
netsh interface portproxy add $kind listenaddress=0.0.0.0 listenport=$door connectaddress=$target connectport=$game
New-NetFirewallRule -DisplayName '$rule' -Direction Inbound -Action Allow -Protocol TCP -LocalPort $door -RemoteAddress LocalSubnet"
  sleep 1
fi

wifi=$(ask "(Get-NetIPConfiguration | Where-Object { \$_.IPv4DefaultGateway -and \$_.NetAdapter.Status -eq 'Up' }).IPv4Address.IPAddress" | head -1)
if [ -z "$wifi" ]; then
  echo "✗ Cet ordinateur n'est connecté à aucun réseau."
  exit 1
elif reaches "$wifi:$door"; then
  echo "✓ Les téléphones du même Wi-Fi peuvent ouvrir http://$wifi:$door"
else
  echo "✗ http://$wifi:$door ne répond pas. Redirections de Windows :"
  ask "netsh interface portproxy show all"
  echo "Programme qui occupe le port $door :"
  ask "Get-NetTCPConnection -State Listen -LocalPort $door -ErrorAction SilentlyContinue | ForEach-Object { (Get-Process -Id \$_.OwningProcess).ProcessName } | Sort-Object -Unique"
  exit 1
fi
case $target in
  127.0.0.1 | ::1) ;;
  *) echo "Attention : cette adresse change quand l'ordinateur redémarre, relance alors « pnpm phones »." ;;
esac
