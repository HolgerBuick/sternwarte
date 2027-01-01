#!/usr/bin/env bash
# Sorgt dafuer, dass der Eingang (Caddy) die Weiche /api/wecker kennt. Ein erneutes "install.sh" der Lern-App schreibt
# die Caddy-Datei neu; dann traegt dieses Skript (per cron) die Weiche wieder ein.
set -euo pipefail
CADDY="${CADDY:-mpgame-caddy-1}"
FILE="${FILE:-$(docker inspect "$CADDY" --format '{{range .Mounts}}{{if eq .Destination "/etc/caddy/Caddyfile"}}{{.Source}}{{end}}{{end}}')}"
[ -f "$FILE" ] || { echo "Caddy-Datei des Eingangs nicht gefunden."; exit 1; }
reload() { docker exec "$CADDY" caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1; }

if grep -q '# wecker$' "$FILE"; then exit 0; fi
grep -q '^'$'\t''handle /api/lernstand\* {$' "$FILE" || { echo "Die Caddy-Datei sieht anders aus als erwartet. Nichts geaendert."; exit 1; }
BACKUP=$(mktemp); NEU=$(mktemp); cp "$FILE" "$BACKUP"
awk '/^\thandle \/api\/lernstand\* \{$/ && !da { print "\thandle /api/wecker* { # wecker"; print "\t\treverse_proxy wecker:3300"; print "\t}"; da=1 } { print }' "$BACKUP" > "$NEU"
# Inhalt ersetzen statt Datei: der Container sieht nur genau diese Datei.
cat "$NEU" > "$FILE"; rm -f "$NEU"
if ! reload; then
  cat "$BACKUP" > "$FILE"; reload || true; rm -f "$BACKUP"
  echo "Die neue Weiche wurde nicht angenommen. Der Eingang ist wie vorher."; exit 1
fi
rm -f "$BACKUP"
echo "$(date -Is) Weiche fuer /api/wecker eingetragen"
