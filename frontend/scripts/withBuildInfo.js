const { execFileSync } = require("node:child_process");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const git = (...args) =>
  execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();

/** Returns the commit of this checkout, marked if files were changed since then. */
function readCommit() {
  try {
    // An unpacked source archive can be located inside another repository.
    return git("rev-parse", "--show-toplevel") === root
      ? git("describe", "--always", "--dirty", "--abbrev=40", "--exclude=*")
      : "";
  } catch {
    // Source archives and Docker images contain no Git metadata.
    return "";
  }
}

// The commit identifies the exact source of a build. It is only part of the page source
// (see public/index.html) and never shown, while the version comes from package.json.
// Docker builds can pass the commit as an argument.
process.env.REACT_APP_REA_COMMIT ||= readCommit();

require("react-scripts/bin/react-scripts");
