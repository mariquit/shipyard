#!/usr/bin/env bash
# Shipyard installer.
#
# Copies agents, commands, and AGENTS.md into the user OpenCode config directory.
#
# A missing validation-loop binary aborts the install before any backup or copy.

set -euo pipefail

SOURCE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

BACKUP=1
DRY_RUN=0

usage() {
  cat <<'EOF'
Usage:
  install.sh [--backup] [--dry-run]
  install.sh --help

Installs into ${XDG_CONFIG_HOME:-$HOME/.config}/opencode.

--backup            Timestamp-backup before overwrite.
                    This is the default.
--dry-run           Print actions after the binary preflight. Write nothing.
--help              Show this help and exit.

The install stops if any validation-loop binary is missing.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --backup)
      BACKUP=1
      shift
      ;;
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      printf 'install.sh: unknown flag: %s\n' "$1" >&2
      exit 1
      ;;
  esac
done

preflight() {
  local missing=0
  local bin
  local required=(
    git
    terraform
    tflint
    kubeconform
    actionlint
    kubectl
    promtool
    sqlfluff
    vacuum
    go
    npm
    npx
    checkov
    trivy
    gitleaks
    conftest
    dbt
    python3
    k6
    jq
  )
  for bin in "${required[@]}"; do
    if ! command -v "$bin" >/dev/null 2>&1; then
      printf 'install.sh: missing required binary: %s\n' "$bin" >&2
      missing=1
    fi
  done
  if ! command -v python3 >/dev/null 2>&1 || ! python3 -m pytest --version >/dev/null 2>&1; then
    printf 'install.sh: missing required binary: pytest\n' >&2
    missing=1
  fi
  if [[ "$missing" -ne 0 ]]; then
    exit 1
  fi
}

preflight

stamp() {
  date +%Y%m%d%H%M%S
}

backup_path() {
  local dest="$1"
  local bak="${dest}.bak.$(stamp)"
  local n=0
  while [[ -e "$bak" ]]; do
    n=$((n + 1))
    bak="${dest}.bak.$(stamp).${n}"
  done
  printf '%s\n' "$bak"
}

say() {
  printf '%s\n' "$*"
}

install_file() {
  local src="$1"
  local dest="$2"
  local dest_dir
  dest_dir="$(dirname "$dest")"
  if [[ "$DRY_RUN" -eq 1 ]]; then
    say "mkdir -p ${dest_dir}"
  else
    mkdir -p "$dest_dir"
  fi
  if [[ -e "$dest" ]]; then
    if [[ "$BACKUP" -eq 1 ]]; then
      local bak
      bak="$(backup_path "$dest")"
      if [[ "$DRY_RUN" -eq 1 ]]; then
        say "cp -a ${dest} ${bak}"
      else
        cp -a "$dest" "$bak"
      fi
    fi
    if [[ "$(realpath "$src")" == "$(realpath "$dest")" ]]; then
      return 0
    fi
  fi
  if [[ "$DRY_RUN" -eq 1 ]]; then
    say "cp -a ${src} ${dest}"
  else
    cp -a "$src" "$dest"
  fi
}

CONFIG_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/opencode"

shopt -s nullglob
for src in "$SOURCE_DIR"/agent/*.md; do
  install_file "$src" "${CONFIG_DIR}/agents/$(basename "$src")"
done
for src in "$SOURCE_DIR"/command/*.md; do
  install_file "$src" "${CONFIG_DIR}/command/$(basename "$src")"
done
shopt -u nullglob

install_file "${SOURCE_DIR}/templates/global-AGENTS.md" "${CONFIG_DIR}/AGENTS.md"
