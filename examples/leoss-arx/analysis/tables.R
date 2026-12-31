# Tables of the analysis. Each function returns a title, the formatted values and a note. All values
# come from the result files, which contain them without rounding.

TABLES <- "output/tables"

RISK_METRICS <- c(AVERAGE = "Average risk", MAXIMUM = "Maximum risk")

# Replaces a value that does not exist, for example the risk limit of the original dataset.
NOT_APPLICABLE <- "\u2013"

yes_no <- function(condition) {
  ifelse(condition, "Yes", "No")
}

# Results always have two decimals. The function percent() is used for settings such as 7.5%.
result_percent <- function(share) {
  sprintf("%.2f%%", 100 * share)
}

# A count together with its share, such as 99 (0.99%).
count_and_share <- function(count, total) {
  sprintf("%s (%s)", number(count), result_percent(count / total))
}

# A limit together with the limited risk, such as 25% (average risk).
describe_limit <- function(limit, metric) {
  sprintf("%s (%s)", percent(limit), tolower(RISK_METRICS[metric]))
}

# Writes the names of the measures into the first column and one dataset into each other column.
measures_as_rows <- function(measures, datasets) {
  rows <- do.call(rbind, lapply(measures, as.character))
  colnames(rows) <- datasets
  data.frame(Measure = names(measures), rows, check.names = FALSE, row.names = NULL)
}

describe_transformation <- function(rows) {
  levels <- lapply(rows[c("age_level", "sex_level", "diagnosis_date_level")], function(level) {
    tolower(describe_level(level))
  })
  sprintf("age: %s; sex: %s; date: %s", levels[[1]], levels[[2]], levels[[3]])
}

# ---- Table 1 to 4: requirements and results ------------------------------------------------------

scenario_table <- function(results) {
  requirements <- results$requirements
  list(
    title = "Requirements of the two scenarios under the two risk configurations",
    data = data.frame(
      "Scenario" = requirements$scenario_name,
      "Risk configuration" = requirements$configuration_name,
      "Release model" = c(NON_PUBLIC = "Non-public", PUBLIC = "Public")[requirements$release_model],
      "Accepted overall risk" = percent(requirements$overall_risk),
      "Probability of an attack" = percent(requirements$attack_probability),
      "Recommended risk limit" = percent(requirements$risk_threshold),
      "Limited risk" = RISK_METRICS[requirements$risk_metric],
      "Minimum class size" = requirements$min_class_size,
      check.names = FALSE),
    note = paste(
      "The recommended risk limit is the accepted overall risk divided by the probability of an attack, but at most",
      "100%. For a public release, the class size is the smallest whole number k with 1/k not above the limit. For a",
      "non-public release, the class size is a separate setting of REA and does not follow from the limit."))
}

attribute_table <- function(results) {
  attributes <- results$attributes
  classification <- ifelse(attributes$direct_identifier == "yes", "Direct identifier",
                    ifelse(attributes$quasi_identifier == "yes", "Quasi-identifier",
                    ifelse(attributes$sensitive_attribute == "yes", "Sensitive attribute", "None of these")))
  list(
    title = "Classification and treatment of the attributes",
    data = data.frame(
      "Attribute" = attributes$column,
      "Data type" = paste0(attributes$data_type, ", ", tolower(attributes$measurement_scale)),
      "Classification in REA" = classification,
      "Excluded in REA" = yes_no(attributes$excluded == "yes"),
      "Type in ARX" = attributes$arx_role,
      "Hierarchy" = ifelse(attributes$hierarchy == "", "None", ATTRIBUTES[attributes$hierarchy]),
      "Treatment" = c(IDENTIFYING = "Removed before the anonymization", QUASI_IDENTIFYING = "Generalized",
                      INSENSITIVE = "Released unchanged")[attributes$arx_role],
      check.names = FALSE),
    note = paste(
      "Sensitive attributes are released unchanged, because the requirements only limit the risk of",
      "re-identification. Suppressed records are removed completely."))
}

result_table <- function(results) {
  experiments <- label_runs(results)
  list(
    title = "Results of the four primary experiments",
    data = measures_as_rows(list(
      "Risk limit" = describe_limit(experiments$risk_threshold, experiments$risk_metric),
      "Required class size" = experiments$min_class_size,
      "Original records" = number(experiments$original_records),
      "Retained records" = count_and_share(experiments$retained_records, experiments$original_records),
      "Suppressed records" = count_and_share(experiments$suppressed_records, experiments$original_records),
      "Equivalence classes" = number(experiments$equivalence_classes),
      "Smallest class" = experiments$achieved_min_class_size,
      "Median class size" = sprintf("%.1f", experiments$median_class_size),
      "Mean class size" = sprintf("%.2f", experiments$average_class_size),
      "Largest class" = experiments$max_class_size,
      "Average risk" = result_percent(experiments$average_risk),
      "Maximum risk" = result_percent(experiments$maximum_risk),
      "Age at diagnosis" = describe_level(experiments$age_level),
      "Sex" = describe_level(experiments$sex_level),
      "Date of diagnosis" = describe_level(experiments$diagnosis_date_level),
      "Information loss" = sprintf("%.4f", experiments$information_loss),
      "Requirement met" = yes_no(experiments$risk_limit_met & experiments$class_size_met)), experiments$label),
    note = paste(
      "The risks and class sizes were calculated from the released records in R. The information loss is the value",
      "that ARX minimizes, from 0 (no loss) to 1 (complete loss). Table 9 contains the runtimes."))
}

level_table <- function(results) {
  experiments <- label_runs(results)
  levels <- hierarchy_levels(results)
  # These values only show the format of each level.
  examples <- c(age = "47", sex = "Female", diagnosis_date = "7.4.2020")
  show_example <- function(hierarchy, name) generalize(examples[[hierarchy]], name)
  selected_by <- function(hierarchy, name) {
    runs <- experiments$label[experiments[[paste0(hierarchy, "_level")]] == name]
    if (length(runs) == 0) return("None")
    if (length(runs) == nrow(experiments)) "All releases" else paste(runs, collapse = "; ")
  }
  list(
    title = "Generalization levels and their use in the releases",
    data = data.frame(
      "Quasi-identifier" = ATTRIBUTES[levels$hierarchy],
      "Level" = levels$level,
      "Meaning" = describe_level(levels$name),
      "Example" = mapply(show_example, levels$hierarchy, levels$name),
      "Selected for" = mapply(selected_by, levels$hierarchy, levels$name),
      check.names = FALSE, row.names = NULL),
    note = paste(
      "All values of an attribute have the same level. The examples show the format and were not taken from a",
      "record."))
}

# ---- Table 5: independent verification -----------------------------------------------------------

verification_table <- function(results) {
  experiments <- label_runs(results)
  columns <- names(results$original)
  datasets <- rbind(results$original, results$verification[columns])
  share <- function(column) count_and_share(datasets[[column]], datasets$records)
  releases_only <- function(values) c(NOT_APPLICABLE, values)
  verification <- results$verification
  difference <- verification$largest_difference_from_java
  list(
    title = "Risks calculated in R from the records of the original dataset and of the releases",
    data = measures_as_rows(list(
      "Records" = number(datasets$records),
      "Equivalence classes" = number(datasets$equivalence_classes),
      "Smallest class" = datasets$min_class_size,
      "Median class size" = sprintf("%.1f", datasets$median_class_size),
      "Mean class size" = sprintf("%.2f", datasets$average_class_size),
      "Largest class" = datasets$max_class_size,
      "Average risk" = result_percent(datasets$average_risk),
      "Maximum risk" = result_percent(datasets$maximum_risk),
      "Unique records" = share("unique_records"),
      "Records in classes of size 2" = share("records_in_classes_of_2"),
      "Records with a risk above 20% (class size below 5)" = share("records_in_classes_below_5"),
      "Records with a risk above 10% (class size below 10)" = share("records_in_classes_below_10"),
      "Records with a risk above 5% (class size below 20)" = share("records_in_classes_below_20"),
      "Risk limit" = releases_only(describe_limit(experiments$risk_threshold, experiments$risk_metric)),
      "Risk limit met" = releases_only(yes_no(verification$risk_limit_met)),
      "Required class size" = releases_only(experiments$min_class_size),
      "Class size met" = releases_only(yes_no(verification$class_size_met)),
      "Largest difference from the results in Java" =
        releases_only(ifelse(difference == 0, "0", sprintf("%.0e", difference)))),
      c("Original dataset", as.character(experiments$label))),
    note = paste(
      "The average risk is the number of classes divided by the number of records. The maximum risk is 1 divided by",
      "the smallest class size. The decisions use values without rounding. The last row covers records, classes, class",
      "sizes and risks. Differences in this order of magnitude result from the limited precision of computers."))
}

# ---- Table 6: privacy criteria -------------------------------------------------------------------

# Compares each requirement with the same requirement without one of its criteria. The difference
# shows whether the criterion has an effect in this dataset.
compare_criteria <- function(results) {
  run_name <- function(metric, limit, class_size) {
    runs <- results$runs
    same_limit <- runs$risk_metric == metric & abs(runs$risk_limit - limit) < TOLERANCE
    runs$run[same_limit & runs$required_min_class_size == class_size][1]
  }
  compare <- function(requirement, criterion, without, redundant) {
    all <- results$candidates[results$candidates$run == requirement$run, ]
    other <- results$candidates[results$candidates$run == without, ]
    data.frame(
      run = requirement$run, criterion,
      feasible = sum(all$feasible == "yes"), feasible_without = sum(other$feasible == "yes"),
      other_suppression = sum(all$required_suppressed_records != other$required_suppressed_records),
      transformation_without = describe_transformation(other[other$selected == "yes", ]),
      same_selection = identical(which(all$selected == "yes"), which(other$selected == "yes")),
      redundant)
  }
  requirements <- results$requirements
  do.call(rbind, lapply(seq_len(nrow(requirements)), function(i) {
    requirement <- requirements[i, ]
    limit <- requirement$risk_threshold
    k <- requirement$min_class_size
    if (requirement$risk_metric == "MAXIMUM") {
      # The limit for the maximum risk and the class size are the same criterion.
      return(compare(requirement, sprintf("Maximum risk of at most %s (class size of at least %d)", percent(limit), k),
                     run_name("MAXIMUM", 1, 1), redundant = FALSE))
    }
    rbind(
      # In classes of at least k records, the average risk can never be higher than 1 / k.
      compare(requirement, sprintf("Average risk of at most %s", percent(limit)), run_name("MAXIMUM", 1 / k, k),
              redundant = limit >= 1 / k),
      compare(requirement, sprintf("Class size of at least %d", k), run_name("AVERAGE", limit, 1),
              redundant = FALSE))
  }))
}

criteria_table <- function(results) {
  comparison <- compare_criteria(results)
  experiments <- label_runs(results)
  no_effect <- comparison$same_selection & comparison$feasible == comparison$feasible_without
  list(
    title = "Effect of each privacy criterion on the possible and the selected transformations",
    data = data.frame(
      "Requirement" = experiments$label[match(comparison$run, experiments$run)],
      "Criterion" = comparison$criterion,
      "Feasible with all criteria" = comparison$feasible,
      "Feasible without this criterion" = comparison$feasible_without,
      "Selected without this criterion" =
        ifelse(comparison$same_selection, "Same transformation", comparison$transformation_without),
      "Combinations with a changed suppression" = comparison$other_suppression,
      "Effect" = ifelse(comparison$redundant, "Redundant in every dataset",
                 ifelse(no_effect, "Not binding in this dataset", "Binding")),
      check.names = FALSE),
    note = sprintf(paste(
      "Each row compares the complete requirement with the requirement without one criterion, for all %d combinations",
      "of levels. A criterion is binding if it changes the feasible combinations or the selected transformation. The",
      "limit for the average risk is redundant if it is not below 1/k, because the class size already ensures it. The",
      "limit for the maximum risk and the class size of a public release are the same criterion. The combination that",
      "removes all quasi-identifiers is never feasible, because ARX then suppresses all records."),
      results$settings$combinations_of_levels))
}

# ---- Table 7: sensitivity ------------------------------------------------------------------------

sensitivity_table <- function(results) {
  runs <- results$runs[results$runs$analysis != "primary", ]
  selected <- results$candidates[results$candidates$selected == "yes", ]
  feasible <- tapply(results$candidates$feasible == "yes", results$candidates$run, sum)
  rows <- selected[match(runs$run, selected$run), ]
  analyses <- c(maximum_risk = "Maximum risk", average_risk = "Average risk", class_size = "Class size",
                single_criterion = "Single criterion")
  limit <- function(metric) ifelse(runs$risk_metric == metric, percent(runs$risk_limit), NOT_APPLICABLE)
  list(
    title = "Results for other requirements",
    data = data.frame(
      "Varied setting" = analyses[runs$analysis],
      "Limit for the maximum risk" = limit("MAXIMUM"),
      "Limit for the average risk" = limit("AVERAGE"),
      "Class size" = ifelse(runs$required_min_class_size == 1, "None", runs$required_min_class_size),
      "Feasible" = as.vector(feasible[runs$run]),
      "Age" = describe_level(rows$age_level),
      "Sex" = describe_level(rows$sex_level),
      "Date" = describe_level(rows$diagnosis_date_level),
      "Suppressed records" = count_and_share(rows$required_suppressed_records, results$original$records),
      "Smallest class" = rows$min_class_size,
      "Average risk" = result_percent(rows$average_risk),
      "Maximum risk" = result_percent(rows$maximum_risk),
      "Information loss" = sprintf("%.4f", rows$information_loss),
      check.names = FALSE, row.names = NULL),
    note = sprintf(paste(
      "Feasible is the number of the %d combinations of levels that meet the requirement with a suppression of at most",
      "%s of the records. A limit for the maximum risk determines the class size. These settings show how the results",
      "depend on the requirements. They do not validate the limits of REA."),
      results$settings$combinations_of_levels, percent(results$settings$suppression_limit)))
}

# ---- Table 8: statistical utility ----------------------------------------------------------------

utility_table <- function(results) {
  experiments <- label_runs(results)
  regression <- results$regression
  changes <- coefficient_changes(regression)
  datasets <- c("original", experiments$run)
  dataset_names <- c("Original dataset", as.character(experiments$label))
  format_values <- function(values, text) ifelse(is.na(values), NOT_APPLICABLE, text)
  signed <- function(values, digits = 4) {
    # A change that is rounded to 0 has no sign.
    format_values(values, sub("^[+-](0\\.0+)$", "\\1", sprintf(paste0("%+.", digits, "f"), values)))
  }

  rows_of_variable <- function(name, term) {
    estimates <- lapply(c(original = "original", released = "released"), function(values) {
      rows <- regression[regression$term == term & regression$values == values, ]
      rows[match(datasets, rows$dataset), ]
    })
    change <- changes[changes$term == term, ]
    change <- change[match(datasets, change$dataset), ]
    odds_ratio <- function(rows) format_values(rows$odds_ratio, sprintf("%.3f", rows$odds_ratio))
    interval <- function(rows) format_values(rows$lower, sprintf("%.3f to %.3f", rows$lower, rows$upper))
    coefficient <- function(rows) {
      format_values(rows$coefficient, sprintf("%.4f (%.4f)", rows$coefficient, rows$standard_error))
    }
    data.frame(Variable = name, measures_as_rows(list(
      "Odds ratio, original values" = odds_ratio(estimates$original),
      "95% confidence interval, original values" = interval(estimates$original),
      "Odds ratio, released values" = odds_ratio(estimates$released),
      "95% confidence interval, released values" = interval(estimates$released),
      "Coefficient (standard error), original values" = coefficient(estimates$original),
      "Coefficient (standard error), released values" = coefficient(estimates$released),
      "Change of the coefficient by suppression" = signed(change$suppression),
      "Change of the coefficient by generalization" = signed(change$generalization),
      "Combined change of the coefficient" = signed(change$combined),
      "Relative change of the coefficient" = format_values(change$relative_change,
                                                           paste0(signed(100 * change$relative_change, 1), "%")),
      "Same direction as in the original dataset" =
        format_values(change$same_direction, yes_no(change$same_direction))), dataset_names), check.names = FALSE)
  }

  counts <- regression[match(datasets, regression$dataset), ]
  counts <- measures_as_rows(list(
    "Records" = number(counts$records),
    "Records with a critical phase" = count_and_share(counts$events, counts$records)), dataset_names)
  list(
    title = "Logistic regression of a documented critical phase on age and sex",
    data = rbind(data.frame(Variable = "All", counts, check.names = FALSE),
                 rows_of_variable("Age", "age"), rows_of_variable("Sex", "sex")),
    note = paste(
      "Age: per 10 years. Sex: male compared with female. The confidence intervals are Wald intervals. The original",
      "values of a release are the original values of its retained records. The change by suppression compares them",
      "with all original records. The change by generalization compares the released with the original values of the",
      "same records. All changes are differences between coefficients, that is, between logarithms of odds ratios. The",
      "relative change refers to the coefficient of the original dataset. No dataset has missing values in these",
      "variables. The datasets contain the same persons, so their estimates are not independent."))
}

# ---- Table 9: environment and performance --------------------------------------------------------

environment_table <- function(results) {
  experiments <- label_runs(results)
  environment <- results$environment
  settings <- results$settings
  runs <- results$runs[match(experiments$run, results$runs$run), ]
  packages <- c("ggplot2", "knitr", "patchwork", "ragg", "renv", "rmarkdown", "scales", "svglite")
  versions <- vapply(packages, function(package) as.character(packageVersion(package)), character(1))
  values <- c(
    "Operating system" = environment$operating_system,
    "R" = environment$r_version,
    "R packages" = paste(packages, versions, collapse = ", "),
    "Pandoc" = environment$pandoc_version,
    "Java" = settings$java_version,
    "ARX" = settings$arx_version,
    "Suppression limit" = percent(settings$suppression_limit),
    "Weight of suppression compared with generalization" = settings$generalization_suppression_factor,
    "Combinations of generalization levels" = settings$combinations_of_levels,
    setNames(sprintf("%.3f s for ARX, %.3f s in total; ARX checked %d combinations; %s",
                     experiments$anonymization_seconds, experiments$total_seconds, runs$combinations_checked_by_search,
                     describe_transformation(experiments)), as.character(experiments$label)),
    "SHA-256 of the dataset" = environment$input_checksum,
    "SHA-256 of the ARX library" = environment$arx_checksum,
    "Git commit" = environment$git_commit)
  list(
    title = "Computing environment, settings and runtimes",
    data = data.frame(Property = names(values), Value = unname(values)),
    note = paste(
      "The time for ARX covers the search for the best transformation. The total time also covers the preparation and",
      "the verification of the release in Java. The runs follow each other in one Java process, which needs additional",
      "time for its first run. The runtimes are therefore not comparable between the configurations. They differ",
      "between computers and between repeated runs. A weight of 0.5 means that suppression and generalization count",
      "equally."))
}

# ---- Export --------------------------------------------------------------------------------------

create_tables <- function(results) {
  list(
    table_1_scenarios = scenario_table(results),
    table_2_attributes = attribute_table(results),
    table_3_results = result_table(results),
    table_4_generalization = level_table(results),
    table_5_verification = verification_table(results),
    table_6_criteria = criteria_table(results),
    table_7_sensitivity = sensitivity_table(results),
    table_8_regression = utility_table(results),
    table_9_environment = environment_table(results))
}

# Writes each table as CSV and all tables into one Word document, in which they can be edited.
save_tables <- function(tables) {
  dir.create(TABLES, recursive = TRUE, showWarnings = FALSE)
  text <- character()
  for (i in seq_along(tables)) {
    table <- tables[[i]]
    write.csv(table$data, file.path(TABLES, paste0(names(tables)[i], ".csv")), row.names = FALSE)
    title <- sprintf("**Table %d. %s**", i, table$title)
    text <- c(text, title, "", knitr::kable(table$data, format = "pipe"), "", table$note, "")
  }
  # The last paragraph sets the pages to landscape format, because some tables have many columns.
  landscape <- paste0('<w:p><w:pPr><w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>',
                      '<w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000"/></w:sectPr></w:pPr></w:p>')
  source <- tempfile(fileext = ".md")
  writeLines(c(text, "```{=openxml}", landscape, "```"), source)
  # Without line limit, Pandoc sets no fixed column widths, and Word fits the columns to their content.
  rmarkdown::pandoc_convert(source, to = "docx", output = file.path(normalizePath(TABLES), "tables.docx"),
                            options = "--columns=10000")
}
