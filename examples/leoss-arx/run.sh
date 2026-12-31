#!/usr/bin/env bash
#
# Creates the four anonymized releases of the LEOSS example. run_all.sh also evaluates them.
# Usage: ./run.sh [input file]

set -euo pipefail

caller="$PWD"
cd "$(dirname "$0")"
source ./common.sh

[ "$#" -le 1 ] || fail "Usage: ./run.sh [input file]"
input="$(input_path "$caller" "${1:-}")"
check_input_exists "$input"

check_java
prepare_arx
if [ "$(sha256 "$input")" != "$INPUT_SHA256" ]; then
  echo "Note: This is not the input file of the reference results. Other results are expected."
fi

compile_programs
run_program LeossAnonymization "$input"
