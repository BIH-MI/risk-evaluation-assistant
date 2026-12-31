# Checks R and Pandoc and installs the R packages of the analysis in the versions of renv.lock.
#
# The packages are stored in analysis/renv, which Git ignores. The R installation, its packages and
# other projects stay unchanged. Only missing packages are downloaded.

if (getRversion() < "4.3") {
  stop("R 4.3 or later is required. This is R ", getRversion(), ".", call. = FALSE)
}

LOCK_FILE <- "analysis/renv.lock"
PACKAGES <- file.path("analysis/renv", R.version$platform, paste0("R-", getRversion()))

install_packages <- function() {
  # Without these settings, renv would use a cache in the home folder and ask for permission.
  Sys.setenv(RENV_PATHS_ROOT = file.path(getwd(), "analysis/renv/downloads"))
  options(renv.consent = TRUE, renv.config.cache.enabled = FALSE, renv.config.install.verbose = TRUE,
          renv.verbose = FALSE)

  # Reads all values of a field from the lock file, such as the names of the packages.
  locked <- function(field) {
    pattern <- sprintf('.*"%s": "([^"]+)".*', field)
    sub(pattern, "\\1", grep(pattern, readLines(LOCK_FILE), value = TRUE))
  }
  if (!all(dir.exists(file.path(PACKAGES, locked("Package"))))) {
    cat("Installing the R packages in analysis/renv. This is necessary only once and can take some minutes.\n")
    dir.create(PACKAGES, recursive = TRUE, showWarnings = FALSE)
  }
  if (!dir.exists(file.path(PACKAGES, "renv"))) {
    # The address contains a date. It always leads to the versions that are named in the lock file.
    install.packages("renv", lib = PACKAGES, repos = locked("URL"), quiet = TRUE)
  }

  # The output of renv contains control characters for a progress display. It is therefore only shown
  # if the installation fails, because it then contains the messages of the compiler.
  output <- tempfile("renv")
  sink(output)
  problem <- tryCatch({
    loadNamespace("renv", lib.loc = PACKAGES)
    # Except for the packages that belong to R, the sandbox hides all other packages of the computer.
    renv::use(lockfile = LOCK_FILE, library = PACKAGES, isolate = TRUE, sandbox = TRUE, verbose = FALSE)
    NULL
  }, error = conditionMessage, finally = sink())
  if (!is.null(problem)) {
    cat(gsub("\033\\[\\?25[hl]|\r", "", readLines(output)), sep = "\n")
    stop(problem, "\nSee the section Troubleshooting in README.md.", call. = FALSE)
  }
}

# Pandoc creates the report. RStudio and Quarto contain a copy that is not on the search path.
find_pandoc <- function() {
  if (is.null(rmarkdown::find_pandoc()$dir)) {
    rmarkdown::find_pandoc(cache = FALSE, dir = Sys.glob(c(
      "/Applications/RStudio.app/Contents/Resources/app/quarto/bin/tools/*",
      "/Applications/quarto/bin/tools/*",
      "/usr/lib/rstudio/resources/app/bin/quarto/bin/tools/*",
      "/opt/quarto/bin/tools/*")))
  }
  # Older versions need an additional program for the references.
  if (!rmarkdown::pandoc_available("2.12")) {
    stop("Pandoc 2.12 or later is required. See https://pandoc.org/installing.html", call. = FALSE)
  }
}

install_packages()
find_pandoc()
