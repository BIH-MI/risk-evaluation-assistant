#!/usr/bin/env bash
#
# Builds and runs the LEOSS anonymization example.
# Usage: ./run.sh [input file]

set -euo pipefail

ARX_JAR="libarx-3.9.1.jar"
ARX_URL="https://github.com/arx-deidentifier/arx/releases/download/v3.9.1/$ARX_JAR"
ARX_SHA256="1f16c67029970d35c9ca6f5e84da85d9efc747d2372567ffb58b54aa5e236456"

# Checksum of the input file that led to results/summary.csv.
INPUT_SHA256="70b05142a5e8acce573943adc2fe55f87aae4d696dfe799f1b1120165843fcb4"

fail() {
  echo "Error: $1" >&2
  exit 1
}

# Linux has sha256sum, macOS has shasum.
sha256() {
  if command -v sha256sum > /dev/null; then
    sha256sum < "$1" | cut -d ' ' -f 1
  else
    shasum -a 256 < "$1" | cut -d ' ' -f 1
  fi
}

[ "$#" -le 1 ] || fail "Usage: ./run.sh [input file]"

# All other paths are relative to this folder, but the input path is relative to the caller.
input="${1:-}"
case "$input" in
  "" | /*) ;;
  *) input="$PWD/$input" ;;
esac
cd "$(dirname "$0")"
input="${input:-data/LEOSS_dataset_v3.csv}"

[ -f "$input" ] || fail "The input file was not found: $input (see data/README.md)"

jdk_version="$(javac -version 2> /dev/null | sed 's/^javac \([0-9]*\).*/\1/' || true)"
[ "${jdk_version:-0}" -ge 17 ] || fail "A Java Development Kit (JDK), version 17 or later, is required."

if [ ! -f "lib/$ARX_JAR" ]; then
  echo "Downloading ARX 3.9.1 (36 MB)"
  mkdir -p lib
  curl --fail --location --silent --show-error --output "lib/$ARX_JAR.part" "$ARX_URL"
  mv "lib/$ARX_JAR.part" "lib/$ARX_JAR"
fi
[ "$(sha256 "lib/$ARX_JAR")" = "$ARX_SHA256" ] \
  || fail "lib/$ARX_JAR has a wrong checksum. Delete the file and try again."

if [ "$(sha256 "$input")" != "$INPUT_SHA256" ]; then
  echo "Note: This is not the input file of the reference results. Other results are expected."
fi

mkdir -p build
javac --release 17 -cp "lib/$ARX_JAR" -d build src/main/java/*.java
java -cp "build:lib/$ARX_JAR" LeossAnonymization "$input"
