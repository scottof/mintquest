#!/usr/bin/env bash
# Deploys MintQuest to a gno.land chain (default: Onyx testnet).
#
# Required env:
#   KEY            gnokey key name that signs everything
#   PASSWORD_FILE  file holding that key's password
# Optional env:
#   GNOKEY         gnokey binary (must match the chain's release), default "gnokey"
#   KEY_HOME       gnokey home dir, default gnokey's own
#   NAMESPACE      default nym-scottof001
#   REMOTE         default https://rpc.onyx.testnets.gno.land:443
#   CHAIN_ID       default onyx-1
#   STEPS          space separated subset of: register slidepuzzle mintquest (default: all)
set -euo pipefail

: "${KEY:?set KEY}"
: "${PASSWORD_FILE:?set PASSWORD_FILE}"
GNOKEY=${GNOKEY:-gnokey}
NAMESPACE=${NAMESPACE:-nym-scottof001}
REMOTE=${REMOTE:-https://rpc.onyx.testnets.gno.land:443}
CHAIN_ID=${CHAIN_ID:-onyx-1}
STEPS=${STEPS:-register slidepuzzle mintquest}
HOME_FLAG=()
[[ -n "${KEY_HOME:-}" ]] && HOME_FLAG=(-home "$KEY_HOME")

ROOT=$(cd "$(dirname "$0")/.." && pwd)
P_PATH="gno.land/p/$NAMESPACE/slidepuzzle/v0"
R_PATH="gno.land/r/$NAMESPACE/mintquest/v0"

tx() {
  # gnokey reads one line: add the newline a password file may lack.
  printf '%s\n' "$(cat "$PASSWORD_FILE")" |
    "$GNOKEY" maketx "$@" -broadcast -chainid "$CHAIN_ID" -remote "$REMOTE" \
      "${HOME_FLAG[@]}" -insecure-password-stdin "$KEY"
}

status() {
  "$GNOKEY" query vm/qpkgmeta_json -remote "$REMOTE" -data "$1" 2>/dev/null |
    sed -n 's/^data: //p' | sed -n 's/.*"status":"\([a-z]*\)".*/\1/p'
}

# On onyx a deploy is parked until the approver type-checks and enables it.
wait_live() {
  for _ in $(seq 1 60); do
    s=$(status "$1")
    echo "  $1: ${s:-unknown}"
    [[ "$s" == "live" ]] && return 0
    sleep 10
  done
  echo "package $1 did not go live in 10 minutes" >&2
  return 1
}

# The module path in gnomod.toml must match the deploy path.
check_module() {
  grep -q "module = \"$2\"" "$1/gnomod.toml" || {
    echo "$1/gnomod.toml does not declare $2" >&2
    exit 1
  }
}

for step in $STEPS; do
  case "$step" in
  register)
    echo "Registering $NAMESPACE"
    tx call -pkgpath gno.land/r/sys/namereg/v0 -func Register -args "$NAMESPACE" \
      -gas-fee 80000ugnot -gas-wanted 40000000
    ;;
  slidepuzzle)
    check_module "$ROOT/gno/p/slidepuzzle" "$P_PATH"
    echo "Deploying $P_PATH"
    tx addpkg -pkgdir "$ROOT/gno/p/slidepuzzle" -pkgpath "$P_PATH" \
      -gas-fee 200000ugnot -gas-wanted 100000000 -max-deposit 20000000ugnot
    wait_live "$P_PATH"
    ;;
  mintquest)
    check_module "$ROOT/gno/r/mintquest" "$R_PATH"
    echo "Deploying $R_PATH"
    tx addpkg -pkgdir "$ROOT/gno/r/mintquest" -pkgpath "$R_PATH" \
      -gas-fee 300000ugnot -gas-wanted 150000000 -max-deposit 30000000ugnot
    wait_live "$R_PATH"
    ;;
  *)
    echo "unknown step $step" >&2
    exit 1
    ;;
  esac
done
echo "Done."
