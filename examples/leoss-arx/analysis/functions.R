# Calculations of the analysis: verification of the releases, evaluation of all transformations and
# logistic regression.
#
# All values are calculated from the records of the input file and of the released files. The
# results of ARX are only used for comparison. Records stay in the memory of R, and only aggregate
# results are written to files.

RELEASES <- "output/releases"
RESULTS <- "output/results"

# ARX writes this sign instead of a removed value.
REMOVED <- "*"

# Largest difference between two numbers that were calculated in different ways.
TOLERANCE <- 1e-9

# ---- Files ---------------------------------------------------------------------------------------

# Reads all values as text. Values such as "n/a" and "*" are categories, as in the Java programs,
# and must not become missing values.
read_records <- function(file) {
  records <- read.table(file, header = TRUE, sep = ";", quote = "", comment.char = "", fill = FALSE,
                        colClasses = "character", na.strings = character(), check.names = FALSE,
                        encoding = "UTF-8")
  stopifnot("R has not read all records of a file." = nrow(records) == length(readLines(file)) - 1)
  records
}

read_result <- function(name) {
  read.csv(file.path(RESULTS, paste0(name, ".csv")))
}

write_result <- function(data, name) {
  write.csv(data, file.path(RESULTS, paste0(name, ".csv")), row.names = FALSE)
}

# Everything that the figures, the tables and the report need. None of these files contains records.
read_all_results <- function() {
  names <- c("experiments", "original", "verification", "class_sizes", "runs", "candidates", "regression",
             "settings", "environment")
  c(list(requirements = read_requirements(), attributes = read_attributes()),
    sapply(names, read_result, simplify = FALSE))
}

read_attributes <- function() {
  read.csv("configurations/attributes.csv", na.strings = character())
}

# Reads the requirements and checks them with the rules of REA.
read_requirements <- function() {
  requirements <- read.csv("configurations/requirements.csv")
  requirements$run <- paste(requirements$scenario, requirements$configuration, sep = "_")

  threshold <- pmin(1, requirements$overall_risk / requirements$attack_probability)
  # A result such as 20.000000000000004 must lead to a class size of 20 and not of 21.
  class_size <- ceiling(round(1 / requirements$risk_threshold, 9))
  public <- requirements$release_model == "PUBLIC"
  stopifnot(
    "A risk threshold is not min(1, overall risk / attack probability)." =
      all(abs(threshold - requirements$risk_threshold) < TOLERANCE),
    "A class size of a public release is not the smallest k with 1 / k <= threshold." =
      all(class_size[public] == requirements$min_class_size[public]))
  requirements
}

# Returns the columns and hierarchies of the quasi-identifiers. The result files of the Java
# programs contain one column with the level of each hierarchy.
quasi_identifiers <- function(attributes) {
  quasi <- attributes[attributes$arx_role == "QUASI_IDENTIFYING", c("column", "hierarchy")]
  quasi$level_column <- paste0(quasi$hierarchy, "_level")
  quasi
}

# ---- Classes and risks ---------------------------------------------------------------------------

# Generalizes the values of a column. The levels have the same names as in Hierarchies.java.
generalize <- function(values, level) {
  if (level %in% c("exact", "day")) {
    return(values)
  }
  if (level == "removed") {
    return(rep(REMOVED, length(values)))
  }
  if (grepl(" years$", level)) {
    width <- as.integer(sub(" years", "", level))
    start <- as.integer(values) %/% width * width
    return(paste0(start, "-", start + width - 1))
  }
  date <- as.Date(values, "%d.%m.%Y")
  year <- format(date, "%Y")
  month <- as.integer(format(date, "%m"))
  switch(level,
         "month" = format(date, "%Y-%m"),
         "quarter" = paste0(year, "-Q", (month + 2) %/% 3),
         "half-year" = paste0(year, "-H", (month + 5) %/% 6),
         "year" = year,
         stop("Unknown generalization level: ", level))
}

# Records with the same quasi-identifiers have the same key and form an equivalence class.
class_keys <- function(records, columns) {
  do.call(paste, c(unname(as.list(records[columns])), sep = "|"))
}

class_sizes <- function(keys) {
  as.vector(table(keys))
}

# Risk model: every person has one record, and an attacker knows the quasi-identifiers. Each record
# of a class then has the risk 1 / class size. The mean over all records is J / N, the number of
# classes divided by the number of records.
summarize_classes <- function(sizes) {
  data.frame(
    records = sum(sizes),
    equivalence_classes = length(sizes),
    min_class_size = min(sizes),
    median_class_size = median(sizes),
    average_class_size = mean(sizes),
    max_class_size = max(sizes),
    average_risk = length(sizes) / sum(sizes),
    maximum_risk = 1 / min(sizes),
    unique_records = sum(sizes == 1),
    records_in_classes_of_2 = 2 * sum(sizes == 2),
    # Records with a risk of more than 20 %, 10 % and 5 %.
    records_in_classes_below_5 = sum(sizes[sizes < 5]),
    records_in_classes_below_10 = sum(sizes[sizes < 10]),
    records_in_classes_below_20 = sum(sizes[sizes < 20]))
}

# Number of classes and records for every class size that occurs.
class_size_distribution <- function(dataset, sizes) {
  classes <- table(sizes)
  size <- as.integer(names(classes))
  data.frame(dataset, class_size = size, classes = as.vector(classes), records = size * as.vector(classes))
}

# ---- Verification of the four releases -----------------------------------------------------------

# Returns the result of the verification and which original records are in the release. The second
# part is needed for the regression and is never written to a file.
verify_release <- function(requirement, records, attributes, summary) {
  quasi <- quasi_identifiers(attributes)
  release <- read_records(file.path(RELEASES, paste0(requirement$run, ".csv")))
  reported <- summary[paste(summary$scenario, summary$configuration, sep = "_") == requirement$run, ]

  # Also ensures that no direct identifier is released and that all quasi-identifiers are present.
  released_columns <- attributes$column[attributes$arx_role != "IDENTIFYING"]
  stopifnot("A release has other columns than expected." = identical(names(release), released_columns))

  # Generalizing the original records must lead to exactly the released records, except for the
  # suppressed classes. This shows that no record was added, changed or lost.
  expected <- records[released_columns]
  expected[quasi$column] <- Map(generalize, records[quasi$column], unlist(reported[quasi$level_column]))
  release_keys <- class_keys(release, quasi$column)
  retained <- class_keys(expected, quasi$column) %in% release_keys
  released_records <- sort(class_keys(release, released_columns))
  stopifnot(
    "A release contains records that do not come from the input file." =
      identical(sort(class_keys(expected[retained, ], released_columns)), released_records),
    "A release contains suppressed records." =
      !paste(rep(REMOVED, nrow(quasi)), collapse = "|") %in% release_keys)

  sizes <- class_sizes(release_keys)
  verified <- summarize_classes(sizes)
  risk <- if (requirement$risk_metric == "AVERAGE") verified$average_risk else verified$maximum_risk
  verified$risk_limit_met <- risk <= requirement$risk_threshold
  verified$class_size_met <- verified$min_class_size >= requirement$min_class_size
  if (!verified$risk_limit_met || !verified$class_size_met) {
    stop("The release ", requirement$run, " does not meet its requirement.")
  }

  verified$largest_difference_from_java <- max(abs(
    unlist(verified[c("records", "equivalence_classes", "min_class_size", "average_class_size",
                      "max_class_size", "average_risk", "maximum_risk", "unique_records")]) -
    unlist(reported[c("retained_records", "equivalence_classes", "achieved_min_class_size", "average_class_size",
                      "max_class_size", "achieved_average_risk", "achieved_maximum_risk", "unique_records")])))
  stopifnot(
    "R and Java calculate different risks." = verified$largest_difference_from_java < TOLERANCE,
    "The retained and suppressed records do not add up to the original records." =
      verified$records + reported$suppressed_records == nrow(records))

  # Two releases with the same checksum contain the same records, regardless of their order.
  verified$content_checksum <- digest::digest(released_records, algo = "sha256")
  list(result = cbind(dataset = requirement$run, verified),
       distribution = class_size_distribution(requirement$run, sizes),
       release = release, retained = retained)
}

# ---- Verification of all evaluated transformations -----------------------------------------------

# Information loss of the values of one column: the share of the other values of the column that
# belong to the same group. It is 0 for an exact and 1 for a removed value.
value_loss <- function(values, groups) {
  first <- !duplicated(values)
  values_in_group <- table(groups[first])
  as.vector(values_in_group[groups] - 1) / (sum(first) - 1)
}

# Applies one combination of levels. Returns one row per class with its size and its total loss for
# each quasi-identifier.
classes_after_generalization <- function(records, quasi, levels) {
  groups <- Map(generalize, records[quasi$column], levels)
  loss <- mapply(value_loss, records[quasi$column], groups)
  classes <- rowsum(cbind(size = 1, loss), class_keys(groups, quasi$column))
  # ARX treats records without any quasi-identifier as suppressed, so that nothing is released.
  if (all(levels == "removed")) classes[0, , drop = FALSE] else classes
}

# Applies the suppression rule of ARX. Classes that are too small are always suppressed. If the
# average risk is still too high, the smallest remaining classes follow, because they contribute
# most to it. Of classes with the same size, ARX first suppresses the one with the lowest loss.
suppress_classes <- function(classes, min_class_size, average_limit) {
  classes <- classes[classes[, "size"] >= min_class_size, , drop = FALSE]
  loss <- rowSums(classes[, -1, drop = FALSE])
  classes <- classes[order(-classes[, "size"], -loss), , drop = FALSE]
  average_risk <- seq_len(nrow(classes)) / cumsum(classes[, "size"])
  classes[average_risk <= average_limit + TOLERANCE, , drop = FALSE]
}

# Applies one requirement to the classes of one combination of levels. The names are those of the
# columns in candidates.csv. Without a feasible release, only the required suppression is known.
evaluate_classes <- function(classes, run, original_records, suppression_limit) {
  average_limit <- if (run$risk_metric == "AVERAGE") run$risk_limit else 1
  retained <- suppress_classes(classes, run$required_min_class_size, average_limit)
  sizes <- retained[, "size"]
  suppressed <- original_records - sum(sizes)
  result <- c(required_suppressed_records = suppressed, retained_records = NA, equivalence_classes = NA,
              min_class_size = NA, average_risk = NA, maximum_risk = NA, information_loss = NA)
  if (length(sizes) > 0 && suppressed <= suppression_limit * original_records) {
    # Suppressed values have the loss 1. ARX combines the columns with a geometric mean.
    loss <- (colSums(retained[, -1, drop = FALSE]) + suppressed) / original_records
    result[-1] <- c(sum(sizes), length(sizes), min(sizes), length(sizes) / sum(sizes), 1 / min(sizes),
                    prod(1 + loss)^(1 / length(loss)) - 1)
  }
  result
}

# Repeats all evaluations of SupplementaryAnalysis.java without ARX and compares the results.
verify_candidates <- function(records, attributes, runs, candidates, suppression_limit) {
  quasi <- quasi_identifiers(attributes)
  combinations <- unique(candidates[quasi$level_column])
  stopifnot("The evaluated combinations of levels are not complete." =
              identical(candidates$run, rep(runs$run, each = nrow(combinations))))

  classes <- lapply(seq_len(nrow(combinations)), function(i) {
    classes_after_generalization(records, quasi, unlist(combinations[i, ]))
  })
  calculated <- do.call(rbind, lapply(seq_len(nrow(runs)), function(i) {
    t(sapply(classes, evaluate_classes, runs[i, ], nrow(records), suppression_limit))
  }))
  reported <- as.matrix(candidates[colnames(calculated)])
  stopifnot(
    "R and ARX disagree about the feasible combinations of levels." =
      identical(unname(is.na(calculated)), unname(is.na(reported))) &&
      identical(unname(is.na(calculated[, "average_risk"])), candidates$feasible == "no"),
    "R and ARX calculate different results for a combination of levels." =
      max(abs(calculated - reported), na.rm = TRUE) < TOLERANCE)
}

# ARX must have selected the only feasible combination with the lowest loss.
verify_selection <- function(candidates) {
  for (run in split(candidates, candidates$run)) {
    lowest <- which(run$information_loss < min(run$information_loss, Inf, na.rm = TRUE) + TOLERANCE)
    stopifnot("ARX has not selected the combination of levels with the lowest loss." =
                length(lowest) <= 1 && identical(lowest, which(run$selected == "yes")))
  }
}

# ---- Logistic regression -------------------------------------------------------------------------

# Age in decades. An age group such as 45-49 is represented by its midpoint 47, because the exact
# age is not part of a release. All groups of the hierarchy have two closed ends.
age_in_decades <- function(age) {
  vapply(strsplit(age, "-", fixed = TRUE), function(ends) mean(as.numeric(ends)) / 10, numeric(1))
}

# Estimates how age and sex are associated with a documented critical phase. The column "values"
# tells whether the original or the released values of the records were used.
fit_regression <- function(dataset, values, records) {
  stopifnot("The outcome of the regression has unexpected values." =
              all(records$Critical.phase %in% c("yes", "no")))
  critical <- records$Critical.phase == "yes"
  result <- data.frame(dataset, values, term = c("age", "sex"), records = nrow(records), events = sum(critical),
                       coefficient = NA, standard_error = NA, odds_ratio = NA, lower = NA, upper = NA,
                       p_quadratic_age = NA)
  if (any(records[c("Age.at.diagnosis", "Sex")] == REMOVED)) {
    return(result) # The model cannot be estimated without age or sex.
  }

  age <- age_in_decades(records$Age.at.diagnosis)
  sex <- factor(records$Sex, levels = c("Female", "Male"))
  stopifnot("Age or sex has missing values." = !anyNA(age) && !anyNA(sex))
  model <- glm(critical ~ age + sex, family = binomial)
  # The estimates are only valid if the algorithm converges and no group determines the outcome.
  stopifnot("The regression has not converged." = model$converged,
            "The regression has separated groups." = all(abs(fitted(model) - 0.5) < 0.5 - 1e-6))

  estimates <- coef(summary(model))[c("age", "sexMale"), ]
  result$coefficient <- estimates[, "Estimate"]
  result$standard_error <- estimates[, "Std. Error"]
  margin <- qnorm(0.975) * result$standard_error
  result$odds_ratio <- exp(result$coefficient)
  result$lower <- exp(result$coefficient - margin)
  result$upper <- exp(result$coefficient + margin)

  # The model assumes that the logarithm of the odds changes linearly with age. A low p value of this
  # likelihood-ratio test shows that this is a simplification.
  quadratic <- glm(critical ~ age + I(age^2) + sex, family = binomial)
  result$p_quadratic_age <- anova(model, quadratic, test = "LRT")[["Pr(>Chi)"]][2]
  result
}

# Splits the change of each coefficient into two parts: suppression (the retained records with their
# original values) and generalization (the released values of the same records).
coefficient_changes <- function(regression) {
  original <- regression[regression$dataset == "original", ]
  releases <- regression[regression$dataset != "original", ]
  retained <- releases[releases$values == "original", ]
  released <- releases[releases$values == "released", ]
  reference <- original[match(released$term, original$term), ]
  change <- released$coefficient - reference$coefficient
  data.frame(
    dataset = released$dataset,
    term = released$term,
    suppression = retained$coefficient - reference$coefficient,
    generalization = released$coefficient - retained$coefficient,
    combined = change,
    # A relative change has no meaning if the original coefficient is close to 0.
    relative_change = ifelse(abs(reference$coefficient) > 2 * reference$standard_error,
                             change / abs(reference$coefficient), NA),
    same_direction = sign(released$coefficient) == sign(reference$coefficient))
}

# ---- Results of the main experiment --------------------------------------------------------------

# Combines the requirement, the verified result and the runtime of each primary experiment.
summarize_experiments <- function(requirements, summary, verification) {
  verified <- verification[match(requirements$run, verification$dataset), ]
  data.frame(
    requirements[c("run", "scenario_name", "configuration_name", "release_model", "overall_risk",
                   "attack_probability", "risk_threshold", "risk_metric", "min_class_size")],
    original_records = summary$original_records,
    retained_records = verified$records,
    suppressed_records = summary$original_records - verified$records,
    retained_percent = 100 * verified$records / summary$original_records,
    suppressed_percent = 100 * (1 - verified$records / summary$original_records),
    verified[c("equivalence_classes", "median_class_size", "average_class_size", "max_class_size",
               "average_risk", "maximum_risk", "risk_limit_met", "class_size_met")],
    achieved_min_class_size = verified$min_class_size,
    summary[c("age_level", "sex_level", "diagnosis_date_level", "information_loss",
              "anonymization_seconds", "total_seconds")],
    row.names = NULL)
}

# The repository contains the results of an earlier run. Returns the names of the columns that differ.
# Runtimes always differ and are not compared.
compare_with_reference <- function(summary) {
  reference <- read.csv("results/summary.csv")
  columns <- setdiff(names(reference), c("anonymization_seconds", "total_seconds"))
  equal <- vapply(columns, function(column) {
    isTRUE(all.equal(summary[[column]], reference[[column]], tolerance = TOLERANCE))
  }, logical(1))
  columns[!equal]
}

# ---- Reproducibility -----------------------------------------------------------------------------

sha256 <- function(files) {
  vapply(files, function(file) digest::digest(file = file, algo = "sha256"), character(1), USE.NAMES = FALSE)
}

# Checksum of the dataset that belongs to the reference results.
expected_input <- function() {
  strsplit(readLines("data/LEOSS_dataset_v3.csv.sha256"), " ")[[1]][1]
}

# Everything that belongs to the results: configurations, programs, ARX, releases and the results themselves.
checksums <- function(input_checksum) {
  files <- c(Sys.glob(c("configurations/*.csv", "src/main/java/*.java", "lib/*.jar", file.path(RELEASES, "*.csv"))),
             "analysis/functions.R", "analysis/run_analysis.R",
             setdiff(Sys.glob(file.path(RESULTS, "*.csv")), file.path(RESULTS, "checksums.csv")))
  data.frame(file = c("input dataset", files), sha256 = c(input_checksum, sha256(files)))
}

# Existing results may only be used if nothing has changed since they were calculated.
check_existing_results <- function() {
  if (!file.exists(file.path(RESULTS, "checksums.csv"))) {
    stop("There are no complete results in ", RESULTS, ". Start ./run_all.sh with the input file.")
  }
  recorded <- read_result("checksums")
  current <- checksums(expected_input())
  changed <- setdiff(union(recorded$file, current$file), merge(recorded, current)$file)
  # The releases contain individual records and may have been moved to a safe place. This is not an error.
  changed <- changed[dirname(changed) != RELEASES | file.exists(changed)]
  if (length(changed) > 0) {
    stop("The existing results do not match the current files: ", paste(changed, collapse = ", "),
         ". Start ./run_all.sh with the input file.")
  }
}

# The commit that contains the scripts, or a note if the example is not used in a Git repository.
git_commit <- function() {
  git <- function(...) suppressWarnings(system2("git", c(...), stdout = TRUE, stderr = FALSE))
  commit <- tryCatch(git("rev-parse", "HEAD"), error = function(e) character())
  if (length(commit) != 1) {
    return("not available")
  }
  if (length(git("status", "--porcelain", "--", ".")) > 0) paste(commit, "with local changes") else commit
}

# Describes the calculation without the name of the user, the name of the computer or a local path.
describe_environment <- function(input_checksum, reference_differences) {
  data.frame(
    r_version = as.character(getRversion()),
    operating_system = sessionInfo()$running,
    platform = R.version$platform,
    pandoc_version = as.character(rmarkdown::pandoc_version()),
    arx_checksum = sha256(Sys.glob("lib/*.jar")),
    input_checksum = input_checksum,
    git_commit = git_commit(),
    reference_differences = paste(reference_differences, collapse = ", "))
}

# sessionInfo() also contains local paths, the language and the time zone. They are left out.
write_session_info <- function(file) {
  lines <- capture.output(print(sessionInfo(), locale = FALSE, tzone = FALSE))
  writeLines(lines[!grepl("^(BLAS|LAPACK):", lines)], file)
}
