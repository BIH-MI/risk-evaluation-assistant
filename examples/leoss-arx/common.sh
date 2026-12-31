# Settings and functions that run.sh and run_all.sh share. This file is not a command of its own.

ARX_JAR="libarx-3.9.1.jar"
ARX_URL="https://github.com/arx-deidentifier/arx/releases/download/v3.9.1/$ARX_JAR"
ARX_SHA256="1f16c67029970d35c9ca6f5e84da85d9efc747d2372567ffb58b54aa5e236456"

# Only the input file with this checksum leads to results/summary.csv.
INPUT_SHA256="$(cut -d ' ' -f 1 data/LEOSS_dataset_v3.csv.sha256)"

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

# Usage: input_path <folder of the caller> <input path>
# All other paths are relative to this folder, but the input path is relative to the caller.
input_path() {
  case "$2" in
    "") echo "data/LEOSS_dataset_v3.csv" ;;
    /*) echo "$2" ;;
    *) echo "$1/$2" ;;
  esac
}

check_input_exists() {
  [ -f "$1" ] || fail "The input file was not found: $1 (see data/README.md)"
}

check_java() {
  local version
  version="$(javac -version 2> /dev/null | sed 's/^javac \([0-9]*\).*/\1/' || true)"
  [ "${version:-0}" -ge 17 ] || fail "A Java Development Kit (JDK), version 17 or later, is required."
}

# Downloads ARX in the first run and verifies the file in every run.
prepare_arx() {
  if [ ! -f "lib/$ARX_JAR" ]; then
    echo "Downloading ARX 3.9.1 (36 MB)"
    mkdir -p lib
    curl --fail --location --silent --show-error --output "lib/$ARX_JAR.part" "$ARX_URL" \
      || fail "ARX could not be downloaded from $ARX_URL"
    mv "lib/$ARX_JAR.part" "lib/$ARX_JAR"
  fi
  [ "$(sha256 "lib/$ARX_JAR")" = "$ARX_SHA256" ] \
    || fail "lib/$ARX_JAR has a wrong checksum. Delete the file and try again."
}

compile_programs() {
  mkdir -p build
  javac --release 17 -cp "lib/$ARX_JAR" -d build src/main/java/*.java
}

# Usage: run_program <class name> <input file>
run_program() {
  java -cp "build:lib/$ARX_JAR" "$1" "$2"
}
