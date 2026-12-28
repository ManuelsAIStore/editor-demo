#!/usr/bin/env bash
# Sends dist/ to the German server, always encrypted (FTPS, the server's certificate must be valid).
# Order: pictures, styles and fonts first, then the pages, old files last. If it breaks off, the old site is still whole.
# Needs FTP_HOST, FTP_USER and LFTP_PASSWORD from GitHub's secrets. The runs of a public repository can be read by anyone,
# so nothing about the account is printed.
#   upload.sh send           the normal upload
#   upload.sh break          stops in the middle on purpose, before the pages
#   upload.sh folder         only signs in and looks: is the folder there, is it empty? Changes nothing
#   upload.sh look           what this user can reach outside its folder, as yes or no
set -euo pipefail
: "${FTP_HOST:?secret missing}" "${FTP_USER:?secret missing}" "${LFTP_PASSWORD:?secret missing}"
SAFE="set ftp:ssl-force true; set ftp:ssl-protect-data true; set ssl:verify-certificate true; set ssl:check-hostname true
set net:max-retries 3; set net:timeout 20; set net:reconnect-interval-base 3; set cmd:fail-exit true
set xfer:use-temp-file true; set xfer:temp-file-name .neu.*
open --env-password -u \"$FTP_USER\" \"ftp://$FTP_HOST\""
run() { lftp -c "$SAFE
$1"; }
MIRROR="mirror --reverse --no-perms --no-umask --parallel=4"

# complete <from> <to>: compares every size on the server and sends again what is missing or cut short
complete() {
  local open left try
  for try in 1 2 3 4; do
    # On its own line, so that a lost connection stops the script and is not taken for "nothing left"
    open=$(run "$MIRROR --ignore-time --dry-run $1 $2")
    left=$(grep -cE '^(put|get|mput|mirror) ' <<<"$open" || true)
    [ "$left" = 0 ] && return 0
    [ "$try" = 4 ] && break
    echo "Not complete on the server, sent again: $left"
    run "$MIRROR --ignore-time $1 $2"
  done
  echo "::error::Dateien kamen dreimal unvollständig an. Alte Dateien wurden nicht gelöscht."
  exit 1
}

case "${1:-send}" in
  folder)
    # The server's own answers, without the name of the account
    lftp -c "debug 4
$SAFE
set net:max-retries 1
pwd; cls -1a" > /tmp/folder.txt 2>&1 && echo "Signing in and listing: works" || echo "Signing in and listing: FAILED"
    sed -E "s/${FTP_HOST%%.*}/ACCOUNT/g" /tmp/folder.txt | head -60 ;;
  send)
    # Old files get deleted, so never work in a folder that holds something else. Our mark shows that it is the right one
    listing=$(run "cls -1a")
    there=$(sed 's#/$##' <<<"$listing" | grep -vxE '\.{1,2}|\.ftpquota' || true)
    if [ -n "$there" ] && ! grep -qx '\.editor-demo' <<<"$there"; then
      echo "::error::Der Ordner dieses FTP-Benutzers enthält schon $(wc -l <<<"$there") fremde Einträge. Es wurde nichts hochgeladen und nichts gelöscht."
      exit 1
    fi
    echo 'This folder belongs to the demo. Every upload replaces what is in it.' > dist/.editor-demo
    run "put -O . dist/.editor-demo"
    # A file with a hash in its name is the same if its size is the same
    run "$MIRROR --ignore-time dist/_astro _astro
$MIRROR --ignore-time dist/p p"
    complete dist/_astro _astro
    complete dist/p p
    echo "1 of 3: styles and pictures are there"
    run "$MIRROR --transfer-all --exclude-glob _astro/ --exclude-glob p/ dist ."
    complete dist .
    echo "2 of 3: pages are there"
    run "$MIRROR --delete --ignore-time --only-missing dist ."
    echo "3 of 3: old files are gone" ;;
  break)
    # Slow on purpose, so that it is cut off in the middle of a new picture
    head -c 3000000 /dev/urandom > dist/p/abbruch-test.bin
    if timeout 8 lftp -c "$SAFE
set net:limit-rate 0:100000
$MIRROR --ignore-time dist/p p"; then echo "It was not cut off"; exit 1; fi
    echo "::error::Upload auf dem halben Weg abgebrochen (Test). Die alte Website bleibt online."
    exit 1 ;;
  look)
    root=$(run "cls -1a /" | sed 's#^/##')
    echo "Listing works at all: $([ -n "$root" ] && echo yes || echo NO)"
    has() { grep -qx "$1" <<<"$root" && echo yes || echo no; }
    echo "The top folder of this user is the website itself: $(has index.html)"
    echo "Number of entries it sees at the top: $(grep -vcE '^\.{1,2}/?$' <<<"$root")"
    up=$(run "cd ../../../../..; cls -1a" 2>/dev/null | sed 's#^/##' || echo refused)
    echo "Going up five folders leads out of it: $([ "$up" = "$root" ] || [ "$up" = refused ] && echo no || echo YES)"
    for place in /www /www/htdocs "/www/htdocs/${FTP_HOST%%.*}" /mail /home /etc /var /tmp; do
      n=$(lftp -c "$SAFE
cls -1 \"$place\"" 2>/dev/null | wc -l || true)
      echo "Can list ${place//${FTP_HOST%%.*}/ACCOUNT}: $([ "$n" -gt 0 ] && echo YES || echo no)"
    done ;;
esac
