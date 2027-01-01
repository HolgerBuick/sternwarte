#!/usr/bin/env bash
# Richtet den Wecker (Meldungen aufs Handy) auf dem Server ein. Nochmal ausfuehren = aktualisieren.
#   curl -fsSL https://holgerbuick.github.io/sternwarte/server/install.sh | sudo bash
# Wieder entfernen:
#   sudo bash /opt/wecker/install.sh weg
# Eigener Ordner, eigener Container. Einzige Beruehrung mit anderen: eine Weiche im Eingang (siehe door.sh).
set -euo pipefail
main() {
  local W=/opt/wecker SRC="${SRC:-https://holgerbuick.github.io/sternwarte/server}" URL="${URL:-https://insel.tsoo.de/api/wecker}" CADDY=mpgame-caddy-1
  stop() { echo; echo "ABGEBROCHEN: $*"; exit 1; }
  [ "$(id -u)" = 0 ] || stop "Bitte mit sudo ausfuehren."
  docker compose version >/dev/null 2>&1 || stop "Docker fehlt auf diesem Server."
  docker network inspect lernapp >/dev/null 2>&1 || stop "Zuerst muss die Lern-App eingerichtet sein."

  if [ "${1:-}" = weg ]; then
    rm -f /etc/cron.d/wecker
    local file; file=$(docker inspect "$CADDY" --format '{{range .Mounts}}{{if eq .Destination "/etc/caddy/Caddyfile"}}{{.Source}}{{end}}{{end}}')
    local neu; neu=$(mktemp); awk '/# wecker$/ { weg=3 } weg > 0 { weg--; next } { print }' "$file" > "$neu"; cat "$neu" > "$file"; rm -f "$neu"
    docker exec "$CADDY" caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1 || true
    if [ -f "$W/docker-compose.yml" ]; then (cd "$W" && docker compose down); fi
    echo "Entfernt. Schluessel und Termine liegen noch in $W/data."; return
  fi

  echo "1/3 Dienst laden und bauen"
  mkdir -p "$W/data"; chown 1000:1000 "$W/data"; chmod 700 "$W/data"
  local f; for f in wecker.mjs Dockerfile door.sh install.sh; do curl -fsSL "$SRC/$f" -o "$W/$f.neu" || stop "$f konnte nicht geladen werden."; done
  grep -q "export function wecker" "$W/wecker.mjs.neu" || stop "Die geladene Datei ist nicht die richtige."
  for f in wecker.mjs Dockerfile door.sh install.sh; do mv "$W/$f.neu" "$W/$f"; done
  cat > "$W/docker-compose.yml" <<'Y'
name: wecker
services:
  wecker:
    build: .
    container_name: wecker
    restart: unless-stopped
    read_only: true
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    mem_limit: 128m
    environment: { PORT: "3300", HOST: "0.0.0.0", DIR: "/data" }
    volumes: [ "./data:/data" ]
    networks: [lernapp]
networks:
  lernapp: { external: true }
Y
  (cd "$W" && docker compose up -d --build --force-recreate)
  local i ok=""
  for i in $(seq 20); do
    if docker exec wecker node -e "fetch('http://127.0.0.1:3300/api/wecker').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"; then ok=1; break; fi; sleep 1
  done
  [ -n "$ok" ] || { docker logs --tail 20 wecker || true; stop "Der Wecker startet nicht. Am Eingang wurde nichts geaendert."; }

  echo "2/3 Weiche im Eingang eintragen"
  bash "$W/door.sh" || stop "Die Weiche liess sich nicht eintragen."
  echo "*/5 * * * * root bash $W/door.sh >> /var/log/wecker.log 2>&1" > /etc/cron.d/wecker

  echo "3/3 Pruefen"
  ok=""
  for i in $(seq 20); do
    if curl -fsS --max-time 5 "$URL" 2>/dev/null | grep -q schluessel; then ok=1; break; fi; sleep 2
  done
  [ -n "$ok" ] || stop "Der Wecker antwortet nicht von aussen."
  echo; echo "FERTIG. Der Wecker laeuft."
}
main "$@"; exit
