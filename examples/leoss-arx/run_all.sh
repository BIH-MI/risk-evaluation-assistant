#!/usr/bin/env bash
#
# Runs the complete LEOSS analysis: anonymization with ARX, evaluation in R, figures, tables and
# the HTML report.
# Usage: ./run_all.sh [input file]

set -euo pipefail

caller="$PWD"
cd "$(dirname "$0")"
source ./common.sh

show_help() {
  cat << 'END'
Usage: ./run_all.sh [input file]

Runs the complete analysis and creates output/report.html. Existing results in output are deleted.

  input file   Path to LEOSS_dataset_v3.csv. The default is data/LEOSS_dataset_v3.csv.
  --help       Shows this text.

Other commands:

  ./run.sh [input file]
               Creates only the four anonymized datasets.
  Rscript --vanilla analysis/run_analysis.R
               Creates the figures, tables and report again from existing results, without the dataset.

README.md describes the required software and the generated files.
END
}

start_step() {
  printf '\n[%d/8] %s\n' "$1" "$2"
}

case "${1:-}" in
  -h | --help)
    show_help
    exit
    ;;
  -*) fail "Unknown option: $1 (see ./run_all.sh --help)" ;;
esac
[ "$#" -le 1 ] || fail "Usage: ./run_all.sh [input file]"
input="$(input_path "$caller" "${1:-}")"
# A missing file is reported before anything is downloaded.
check_input_exists "$input"

# The first command that fails ends this script. The summary therefore only appears after success.
trap '[ "$?" -eq 0 ] || echo "The analysis stopped in the last step above. There is no new report." >&2' EXIT

start_step 1 "Checking the dependencies"
check_java
command -v Rscript > /dev/null || fail "R was not found. Install R from https://cran.r-project.org"
Rscript --vanilla analysis/packages.R
prepare_arx
compile_programs
echo "Java, R, Pandoc, the R packages and ARX are available."

start_step 2 "Validating the input dataset"
[ "$(sha256 "$input")" = "$INPUT_SHA256" ] \
  || fail "The input file is not the dataset version of this analysis (see data/README.md)."
echo "The checksum is correct."

start_step 3 "Running the four ARX configurations"
run_program LeossAnonymization "$input"

start_step 4 "Evaluating all transformations and other requirements"
run_program SupplementaryAnalysis "$input"

# This script shows the steps 5 to 8 and the summary.
Rscript --vanilla analysis/run_analysis.R "$input"
echo "Total time:                  $SECONDS seconds"
