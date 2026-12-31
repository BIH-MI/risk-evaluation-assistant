# Tables of the analysis. Each function returns a title, the formatted values and a note. All values
# come from the result files, which contain them without rounding. A table with a column "Part" is shown
# as several tables with the same columns.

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

# Writes a change with its sign. A change that is rounded to 0 has no sign.
signed <- function(values, digits) {
  text <- sub("^[+-](0\\.0+)$", "\\1", sprintf(paste0("%+.", digits, "f"), values))
  sub("-", "\u2212", text, fixed = TRUE)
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
      "Overall risk threshold" = percent(requirements$overall_risk),
      "Attack probability" = percent(requirements$attack_probability),
      "Risk metric" = RISK_METRICS[requirements$risk_metric],
      "Risk limit" = percent(requirements$risk_threshold),
      "Minimum class size" = requirements$min_class_size,
      check.names = FALSE),
    note = paste(
      "The risk limit is the anonymization threshold that REA recommends. It is the overall risk threshold divided by",
      "the attack probability, but at most 100%. For a public release, the minimum class size is the smallest whole",
      "number k with 1/k not above the limit. For a non-public release, the class size is an additional safeguard of",
      "REA and does not follow from the limit."))
}

attribute_table <- function(results) {
  attributes <- results$attributes
  data_types <- c(STRING = "Text", INTEGER = "Whole number", BOOLEAN = "Yes or no", DATETIME = "Date")
  classification <- ifelse(attributes$direct_identifier == "yes", "Direct identifier",
                    ifelse(attributes$quasi_identifier == "yes", "Quasi-identifier",
                    ifelse(attributes$sensitive_attribute == "yes", "Sensitive attribute", "None of these")))
  list(
    title = "Classification and treatment of the attributes",
    data = data.frame(
      "Attribute" = attributes$column,
      "Data type" = data_types[attributes$data_type],
      "Scale" = paste0(substr(attributes$measurement_scale, 1, 1), tolower(substring(attributes$measurement_scale, 2))),
      "Classification in REA" = classification,
      "Excluded in REA" = yes_no(attributes$excluded == "yes"),
      "Role in ARX" = c(IDENTIFYING = "Identifying", QUASI_IDENTIFYING = "Quasi-identifying",
                        INSENSITIVE = "Insensitive")[attributes$arx_role],
      "Treatment" = c(IDENTIFYING = "Removed before the anonymization", QUASI_IDENTIFYING = "Generalized",
                      INSENSITIVE = "Released unchanged")[attributes$arx_role],
      check.names = FALSE),
    note = paste(
      "The requirements only limit the risk of re-identification. The sensitive attributes have the role insensitive",
      "in ARX and are not protected against attribute disclosure. Suppressed records are removed with all their",
      "values."))
}

result_table <- function(results) {
  experiments <- label_runs(results)
  list(
    title = "Results of the four primary runs",
    data = measures_as_rows(list(
      "Risk limit" = describe_limit(experiments$risk_threshold, experiments$risk_metric),
      "Minimum class size" = experiments$min_class_size,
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
      "The percentages refer to the original records. The risks and class sizes were calculated from the released",
      "records in R. The information loss is the value that ARX minimizes, from 0 (no loss) to 1 (complete loss)."))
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
  # Two digits are sufficient for the size of a difference, but it must not be rounded to 0.
  difference <- function(values) releases_only(ifelse(values == 0, "0", sprintf("%.1e", values)))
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
      "Minimum class size" = releases_only(experiments$min_class_size),
      "Minimum class size met" = releases_only(yes_no(verification$class_size_met)),
      "Largest difference of counts, class sizes and risks from Java" =
        difference(verification$largest_difference_from_java),
      "Information loss" = releases_only(sprintf("%.6f", verification$information_loss)),
      "Difference of the information loss from ARX" = difference(verification$loss_difference_from_arx)),
      c("Original dataset", as.character(experiments$label))),
    note = paste(
      "The average risk is the number of classes divided by the number of records. The maximum risk is 1 divided by",
      "the size of the smallest class. All decisions use values without rounding. The information loss was calculated",
      "in R from its definition. ARX rounds the loss of each attribute down to ten decimals."))
}

# ---- Table 6: privacy criteria -------------------------------------------------------------------

criteria_table <- function(results) {
  criteria <- compare_criteria(results)
  experiments <- label_runs(results)
  without <- summarize_runs(results)[criteria$without, ]
  criterion <- c(average_risk = "Average risk of at most %s", class_size = "Class size of at least %s",
                 maximum_risk = "Maximum risk of at most %s")[criteria$criterion]
  list(
    title = "Effect of each privacy criterion",
    data = data.frame(
      "Requirement" = experiments$label[match(criteria$run, experiments$run)],
      "Criterion" = sprintf(criterion, ifelse(criteria$criterion == "class_size", criteria$value,
                                              percent(criteria$value))),
      "Feasible combinations" = criteria$feasible,
      "Feasible without the criterion" = criteria$feasible_without,
      "Changed suppression" = criteria$changed_suppression,
      "Changed releases" = criteria$changed_releases,
      "Selected without the criterion" =
        ifelse(criteria$same_selection, "Same release", describe_transformation(without)),
      "Effect" = ifelse(criteria$redundant, "Mathematically redundant",
                 ifelse(criteria$changed_releases == 0, "Not binding in this dataset", "Binding")),
      check.names = FALSE),
    note = sprintf(paste(
      "Each row compares the requirement with the same requirement without one criterion, for all %d combinations of",
      "levels. The changes are numbers of combinations: with another number of suppressed records, or with other",
      "released records or another feasibility. A criterion is mathematically redundant if another criterion ensures",
      "it in every dataset. A limit for the average risk is redundant if it is not below 1/k. A criterion is binding",
      "if at least one release changes without it. For open data, the limit for the maximum risk and the class size",
      "are the same criterion."),
      results$settings$combinations_of_levels))
}

# ---- Table 7: sensitivity ------------------------------------------------------------------------

sensitivity_table <- function(results) {
  runs <- summarize_runs(results)
  runs <- runs[runs$analysis != "primary", ]
  average_limits <- function(analysis) percent(unique(runs$risk_limit[runs$analysis == analysis]))
  parts <- c(
    maximum_risk = "A. Limits for the maximum risk, which determine the class size",
    average_risk = sprintf("B. Limits for the average risk with a class size of %d",
                           min(runs$required_min_class_size[runs$analysis == "average_risk"])),
    class_size = sprintf("C. Class sizes with limits of %s for the average risk",
                         paste(average_limits("class_size"), collapse = " and ")),
    single_criterion = "D. Single criteria: only the class size or only a limit for the average risk")
  # Runs without a solution only have the number of feasible combinations.
  value <- function(column, text) ifelse(is.na(runs$selected), NOT_APPLICABLE, text(runs[[column]]))
  unused <- function(metric) runs$analysis == "single_criterion" & runs$risk_metric == metric
  list(
    title = "Results for other risk limits and class sizes",
    data = data.frame(
      "Part" = parts[runs$analysis],
      "Risk limit" = ifelse(unused("MAXIMUM"), NOT_APPLICABLE, percent(runs$risk_limit)),
      "Minimum class size" = ifelse(unused("AVERAGE"), NOT_APPLICABLE, runs$required_min_class_size),
      "Feasible combinations" = runs$feasible_combinations,
      "Age" = value("age_level", describe_level),
      "Sex" = value("sex_level", describe_level),
      "Date" = value("diagnosis_date_level", describe_level),
      "Suppressed records" = value("required_suppressed_records",
                                   function(count) count_and_share(count, results$original$records)),
      "Smallest class" = value("min_class_size", identity),
      "Average risk" = value("average_risk", result_percent),
      "Maximum risk" = value("maximum_risk", result_percent),
      "Information loss" = value("information_loss", function(loss) sprintf("%.4f", loss)),
      check.names = FALSE, row.names = NULL),
    note = sprintf(paste(
      "Feasible combinations are those of the %d combinations of levels that meet the requirement with a suppression",
      "of at most %s of the records. A dash marks a criterion that is not used or a result that does not exist. Some",
      "rows repeat a requirement of another part or of a primary run. The results do not validate the limits of REA."),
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
  difference <- function(values) format_values(values, signed(values, 4))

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
      "Change of the coefficient by suppression" = difference(change$suppression),
      "Change of the coefficient by generalization" = difference(change$generalization),
      "Combined change of the coefficient" = difference(change$combined),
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
      "Age: per 10 years. Sex: male, with female as reference. The confidence intervals are Wald intervals. The",
      "original values of a release are the original values of its retained records. The change by suppression",
      "compares them with all original records. The change by generalization compares the released with the original",
      "values of the same records. All changes are differences between coefficients, that is, between logarithms of",
      "odds ratios. The relative change refers to the coefficient of the original dataset. No dataset has missing",
      "values in these variables. The datasets contain the same persons, so their estimates are not independent."))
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
      "the verification of the release in Java. These are times of a single execution and not a benchmark. They depend",
      "on the computer and on the order of the runs, because a Java process is slower at its start. A weight of 0.5",
      "means that suppression and generalization count equally."))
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

# Combines the main results of the Tables 3 and 4 for a publication. It is not part of the numbered tables.
combined_table <- function(results) {
  experiments <- label_runs(results)
  list(
    title = "Requirements and results of the four primary runs",
    data = data.frame(
      "Scenario" = experiments$scenario_name,
      "Configuration" = experiments$configuration,
      "Risk limit" = percent(experiments$risk_threshold),
      "Achieved risk" = result_percent(experiments$achieved),
      "Smallest class" = experiments$achieved_min_class_size,
      "Suppressed records" = count_and_share(experiments$suppressed_records, experiments$original_records),
      "Age" = describe_level(experiments$age_level),
      "Date of diagnosis" = describe_level(experiments$diagnosis_date_level),
      "Information loss" = sprintf("%.3f", experiments$information_loss),
      check.names = FALSE),
    note = paste(
      sprintf("The risk is the average risk for the %s and the maximum risk for the %s. The average risk is the mean",
              experiments$scenario_name[experiments$average][1], experiments$scenario_name[!experiments$average][1]),
      "re-identification risk of all released records. The maximum risk is the risk of the records in the smallest",
      "class. The information loss is the value that ARX minimizes, from 0 (no loss) to 1 (complete loss).",
      if (all(experiments$sex_level == "exact")) "Sex is released unchanged in all releases."))
}

# Prepares a table for the report and for Word. A table with a column "Part" is divided into several
# tables. The no-break space prevents a line break within the name El Emam.
table_parts <- function(data) {
  as_text <- function(values) gsub("El Emam", "El\u00a0Emam", values, fixed = TRUE)
  data[] <- lapply(data, as_text)
  names(data) <- as_text(names(data))
  if (!"Part" %in% names(data)) return(list(data))
  split(data[names(data) != "Part"], factor(data$Part, unique(data$Part)))
}

# Columns with numbers are aligned to the right. If the measures are in the rows, a column contains
# numbers and texts and is aligned to the left.
column_alignment <- function(data) {
  number <- "^([0-9][0-9.,]*%?( \\(.*%\\))?|\u2013)$"
  only_numbers <- vapply(data, function(values) all(grepl(number, values)), logical(1))
  ifelse(only_numbers & !"Measure" %in% names(data), "right", "left")
}

save_tables <- function(tables) {
  dir.create(TABLES, recursive = TRUE, showWarnings = FALSE)
  for (name in names(tables)) {
    write.csv(tables[[name]]$data, file.path(TABLES, paste0(name, ".csv")), row.names = FALSE)
  }
}
