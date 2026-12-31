# Verifies the releases of ARX and creates the figures, the tables and the report.
#
#   Rscript --vanilla analysis/run_analysis.R
#     Creates the figures, the tables and the report from the existing results. This form does not
#     need the dataset. It stops if the results do not belong to the current files.
#
#   Rscript --vanilla analysis/run_analysis.R <input file>
#     Calculates the results first. run_all.sh uses this form after the two Java programs.
#
# Start both forms in the folder examples/leoss-arx.

if (!file.exists("analysis/run_analysis.R")) {
  stop("Start this script in the folder examples/leoss-arx.", call. = FALSE)
}
# The sorting order and the special characters must not depend on the language settings of a computer.
invisible(Sys.setlocale("LC_COLLATE", "C"))
for (locale in c("C.UTF-8", "en_US.UTF-8")) {
  if (!l10n_info()[["UTF-8"]]) suppressWarnings(Sys.setlocale("LC_CTYPE", locale))
}

source("analysis/packages.R")
source("analysis/functions.R")
source("analysis/figures.R")
source("analysis/tables.R")
source("analysis/publication.R")

start_step <- function(number, total, title) {
  cat(sprintf("\n[%d/%d] %s\n", number, total, title))
}

# Calculates all results from the records and writes the aggregate values to output/results.
calculate_results <- function(input) {
  input_checksum <- sha256(input)
  if (input_checksum != expected_input()) {
    stop("The input file is not the dataset version of this analysis. See data/README.md.")
  }
  records <- read_records(input)
  attributes <- read_attributes()
  requirements <- read_requirements()
  summary <- read_result("summary")
  candidates <- read_result("candidates")
  suppression_limit <- read_result("settings")$suppression_limit

  # run_all.sh has completed the first four of the eight steps.
  start_step(5, 8, "Verifying the privacy risks in R")
  releases <- lapply(seq_len(nrow(requirements)), function(i) {
    verify_release(requirements[i, ], records, attributes, summary, suppression_limit)
  })
  verification <- do.call(rbind, lapply(releases, `[[`, "result"))
  calculated <- verify_candidates(records, attributes, read_result("runs"), candidates, suppression_limit)
  verify_selection(candidates, verification)
  selected <- match(verification$dataset, ifelse(candidates$selected == "yes", candidates$run, NA))
  verification$information_loss <- calculated[selected, "information_loss"]
  verification$loss_difference_from_arx <- abs(verification$information_loss - candidates$information_loss[selected])
  write_result(compare_with_arx(calculated, candidates), "comparison")
  write_result(select_with_complete_hierarchies(records, attributes, read_result("runs"), candidates,
                                                suppression_limit), "hierarchies")
  original_sizes <- class_sizes(class_keys(records, quasi_identifiers(attributes)$column))
  write_result(verification, "verification")
  write_result(summarize_classes(original_sizes), "original")
  write_result(rbind(class_size_distribution("original", original_sizes),
                     do.call(rbind, lapply(releases, `[[`, "distribution"))), "class_sizes")
  write_result(summarize_experiments(requirements, summary, verification), "experiments")
  cat(nrow(requirements), "releases and", number(nrow(candidates)), "evaluations confirmed without ARX\n")
  differences <- compare_with_reference(summary)
  cat(if (length(differences) == 0) "The primary results are equal to the reference results.\n" else
    paste0("Note: The primary results differ from results/summary.csv in: ", paste(differences, collapse = ", "), "\n"))

  start_step(6, 8, "Estimating the statistical utility")
  regressions <- lapply(releases, function(release) {
    rbind(fit_regression(release$result$dataset, "original", records[release$retained, ]),
          fit_regression(release$result$dataset, "released", release$release))
  })
  regression <- rbind(fit_regression("original", "original", records), do.call(rbind, regressions))
  write_result(regression, "regression")
  cat(nrow(regression) / 2, "logistic regressions estimated\n")

  write_result(describe_environment(input_checksum, differences), "environment")
  write_result(checksums(input_checksum), "checksums")
}

# The report is created from a temporary copy, so that no intermediate files remain in this folder.
create_report <- function() {
  folder <- tempfile("report")
  dir.create(folder)
  file.copy(c("analysis/report.Rmd", "analysis/references.bib"), folder)
  rmarkdown::render(file.path(folder, "report.Rmd"), output_dir = normalizePath("output"), knit_root_dir = getwd(),
                    envir = new.env(), quiet = TRUE)
  write_session_info("output/sessionInfo.txt")
}

print_summary <- function(results, figures, tables) {
  met <- results$verification$risk_limit_met & results$verification$class_size_met
  counts <- count_runs(results)
  cat(sprintf(paste(
    "",
    "Primary runs:                %d of %d meet their requirement",
    "Other runs:                  %d for the sensitivity analysis, %d with a single criterion",
    "Evaluations:                 %s (%d runs with %d combinations of levels each)",
    "Privacy verification:        passed, the risks in R and Java are equal",
    "Figures and tables:          %d and %d",
    "Publication candidates:      output/publication",
    "Report:                      output/report.html\n", sep = "\n"),
    sum(met), length(met), counts$sensitivity, counts$single_criterion,
    number(counts$evaluations), counts$total, counts$combinations, length(figures), length(tables)))
}

main <- function(input) {
  if (length(input) == 1) {
    calculate_results(input)
    steps <- 8
  } else {
    steps <- 3
    start_step(1, steps, "Checking the existing results")
    check_existing_results()
    cat("The results belong to the current dataset version, configurations and programs.\n")
  }
  results <- read_all_results()
  start_step(steps - 1, steps, "Creating the figures and tables")
  figures <- create_figures(results)
  tables <- create_tables(results)
  # An article can use these combinations instead of the separate figures and tables.
  combined_figures <- list(figure_2_3_combined = combined_figure(results))
  combined_tables <- list(table_3_4_combined = combined_table(results))
  save_figures(c(figures, combined_figures))
  save_tables(tables)
  save_word_tables(tables)
  save_publication(
    c(figures[!names(figures) %in% c("figure_2_risk", "figure_3_loss")], combined_figures), c(tables, combined_tables),
    main_figures = c("figure_1_workflow", "figure_2_3_combined", "figure_5_tradeoff"),
    main_tables = c("table_1_scenarios", "table_3_4_combined"))
  start_step(steps, steps, "Rendering the HTML report")
  create_report()
  print_summary(results, figures, tables)
}

tryCatch(main(commandArgs(trailingOnly = TRUE)), error = function(e) {
  message("Error: ", conditionMessage(e))
  quit(status = 1)
})
