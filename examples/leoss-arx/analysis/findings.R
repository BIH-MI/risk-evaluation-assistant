# Sentences of the report that depend on the results. Each function looks at the calculated values and
# returns the text that fits them. If a requirement, a setting or the dataset changes, the report
# therefore describes the new results and contains no interpretation that is no longer correct.

# Joins names in a sentence, such as "a, b and c".
enumerate_all <- function(names) {
  if (length(names) < 2) return(as.character(names))
  paste(paste(head(names, -1), collapse = ", "), "and", tail(names, 1))
}

enumerate <- function(names) {
  enumerate_all(unique(as.character(names)))
}

# Rows of summarize_runs() for one part of the sensitivity analysis, from the mildest to the strictest
# requirement. Runs without a solution are left out.
runs_of <- function(results, analysis) {
  runs <- summarize_runs(results)
  runs <- runs[runs$analysis == analysis & !is.na(runs$selected), ]
  runs[order(-runs$risk_limit, runs$required_min_class_size), ]
}

# ---- Primary results -----------------------------------------------------------------------------

describe_reference <- function(results) {
  differences <- results$environment$reference_differences
  if (is.na(differences) || differences == "") {
    "The results are equal to the reference results in the repository."
  } else {
    sprintf("**The results differ from the reference results in the repository** in: %s.", differences)
  }
}

# The checksums do not depend on the order of the records, but on how often each of them occurs.
same_release <- function(results, runs) {
  length(unique(results$verification$release_checksum[results$verification$dataset %in% runs])) == 1
}

describe_smallest_classes <- function(experiments) {
  if (all(experiments$achieved_min_class_size == experiments$min_class_size)) {
    return(paste("In each of these releases, this class has exactly the required size. The remaining difference exists",
                 "because a class size is a whole number."))
  }
  sprintf("This class has %s records. At least %s records are required.",
          enumerate_all(experiments$achieved_min_class_size), enumerate_all(experiments$min_class_size))
}

# Compares the differences between the scenarios with those between the configurations.
describe_scenario_effect <- function(experiments) {
  loss <- xtabs(information_loss ~ scenario_name + configuration, experiments)
  between_scenarios <- abs(loss[1, ] - loss[2, ])
  between_configurations <- abs(loss[, 1] - loss[, 2])
  if (min(between_scenarios) <= max(between_configurations)) return("")
  "In this example, the choice of the scenario changes the information loss more than the choice of the configuration."
}

describe_trusted_releases <- function(results, runs) {
  experiments <- label_runs(results)
  levels <- describe_transformation(experiments[match(runs, experiments$run), ])
  if (same_release(results, runs)) {
    return(sprintf("Both releases for the Trusted Institute contain the same records (%s).", levels[1]))
  }
  sprintf("The two releases for the Trusted Institute are different (%s and %s).", levels[1], levels[2])
}

# Compares the levels of the releases with the mildest and the strictest class size.
describe_stricter_class_size <- function(results) {
  runs <- summarize_runs(results)
  runs <- runs[runs$analysis == "primary" & runs$risk_metric == "MAXIMUM", ]
  runs <- runs[order(runs$required_min_class_size), ][c(1, nrow(runs)), ]
  levels <- hierarchy_levels(results)
  change <- vapply(names(ATTRIBUTES), function(hierarchy) {
    known <- levels[levels$hierarchy == hierarchy, ]
    diff(known$level[match(runs[[paste0(hierarchy, "_level")]], known$name)])
  }, numeric(1))
  if (!any(change > 0) || !any(change < 0)) return("")
  sprintf(paste("The larger class size leads to a more general %s, but to a more detailed %s. A stricter requirement",
                "therefore does not make every attribute more general."),
          enumerate(tolower(ATTRIBUTES[change > 0])), enumerate(tolower(ATTRIBUTES[change < 0])))
}

# ---- Trade-off between privacy and utility -------------------------------------------------------

describe_feasibility <- function(results) {
  experiments <- label_runs(results)
  feasible <- summarize_runs(results)[experiments$run, "feasible_combinations"]
  sprintf("Of the %d combinations, %s are feasible.", results$settings$combinations_of_levels,
          enumerate(sprintf("%d (%s)", feasible, experiments$label)))
}

describe_optimum <- function(results) {
  runs <- split(results$candidates, results$candidates$run)
  optima <- lengths(lapply(runs, optimal_rows))
  paste(
    sprintf("In each of the %d runs%s, no feasible combination has a lower information loss than the selected one.",
            sum(optima > 0), if (all(optima > 0)) "" else " with a solution"),
    if (any(optima > 1)) sprintf("In %d of these runs, other combinations have the same loss.", sum(optima > 1)) else
      "No other combination has the same loss.",
    if (any(optima == 0)) sprintf("Runs without a feasible combination: %d.", sum(optima == 0)))
}

# Counts the feasible combinations with a lower risk than the selected one in the primary runs.
describe_lower_risks <- function(results) {
  experiments <- label_runs(results)
  lower <- vapply(seq_len(nrow(experiments)), function(i) {
    run <- results$candidates[results$candidates$run == experiments$run[i], ]
    risk <- if (experiments$average[i]) run$average_risk else run$maximum_risk
    sum(risk < experiments$achieved[i] - TOLERANCE, na.rm = TRUE)
  }, numeric(1))
  if (all(lower == 0)) return("In the primary runs, the selected combination also has the lowest risk.")
  sprintf("In the primary runs, %s other feasible combinations have a lower risk than the selected one.",
          paste(unique(range(lower)), collapse = " to "))
}

# Compares the selected levels of a run with the best alternative that is more detailed in at least one
# attribute and not less detailed in the others.
describe_detailed_alternative <- function(results, run, label) {
  candidates <- results$candidates[results$candidates$run == run & results$candidates$feasible == "yes", ]
  selected <- candidates$selected == "yes"
  levels <- hierarchy_levels(results)
  position <- sapply(names(ATTRIBUTES), function(hierarchy) {
    known <- levels[levels$hierarchy == hierarchy, ]
    known$level[match(candidates[[paste0(hierarchy, "_level")]], known$name)]
  })
  difference <- sweep(position, 2, position[selected, ])
  detailed <- candidates[rowSums(difference > 0) == 0 & rowSums(difference < 0) > 0, ]
  if (nrow(detailed) == 0) return("")
  best <- detailed[which.min(detailed$information_loss), ]
  sprintf(paste("For example, the requirement for %s could also be met with more detailed values (%s). This would",
                "require the suppression of %s instead of %s records and lead to an information loss of %.3f instead",
                "of %.3f."),
          label, describe_transformation(best), number(best$required_suppressed_records),
          number(candidates$required_suppressed_records[selected]), best$information_loss,
          candidates$information_loss[selected])
}

describe_complete_hierarchies <- function(results) {
  experiments <- label_runs(results)
  selected <- describe_transformation(results$hierarchies[match(experiments$run, results$hierarchies$run), ])
  changed <- selected != describe_transformation(experiments)
  if (!any(changed)) return("the selected levels stay the same for all releases.")
  paste0("other levels are selected for ",
         enumerate(sprintf("%s (%s)", experiments$label[changed], selected[changed])),
         if (!all(changed)) ". The levels of the other releases stay the same.")
}

# ---- Privacy criteria ----------------------------------------------------------------------------

# Explains the effect of a limit for the average risk in addition to a class size of k.
describe_average_limit <- function(criterion, configuration) {
  limit <- sprintf("The limit of %s (%s)", percent(criterion$value), configuration)
  if (criterion$redundant) {
    return(paste(limit, "is not below this value. It cannot have an effect in any dataset and is mathematically",
                 "redundant."))
  }
  paste(
    limit, "is below this value. It could have an effect in a dataset in which most classes have the minimum size.",
    if (criterion$changed_releases > 0) {
      sprintf("In this dataset, it is binding. It changes %d of the feasible releases.", criterion$changed_releases)
    } else {
      "In this dataset, it is not binding."
    },
    # A different suppression would lead to another release if these combinations were feasible.
    if (criterion$changed_releases == 0 && criterion$changed_suppression > 0) {
      sprintf("It increases the necessary suppression for %d combinations, but they are not feasible in either case.",
              criterion$changed_suppression)
    })
}

# Explains what happens without the class size of each requirement.
describe_class_sizes <- function(results, criteria) {
  experiments <- label_runs(results)
  labels <- experiments$label[match(criteria$run, experiments$run)]
  without <- summarize_runs(results)[criteria$without, ]
  selection <- ifelse(criteria$same_selection, "the same release",
                      sprintf("another release (%s)", describe_transformation(without)))
  # The average risk can be low although some records have a high risk.
  unprotected <- !criteria$same_selection & without$min_class_size %in% 1
  paste(
    "Without the class size,",
    paste(sprintf("%d instead of %d combinations are feasible for %s, and ARX selects %s.", criteria$feasible_without,
                  criteria$feasible, labels, selection), collapse = " "),
    if (any(unprotected)) {
      sprintf(paste("The other %s for %s would contain unique records with a risk of 100%%, although the average",
                    "risk is within the limit."),
              if (sum(unprotected) > 1) "releases" else "release", enumerate(labels[unprotected]))
    })
}

# Explains why the two configurations lead to the same or to different releases for one scenario.
describe_configurations <- function(results, criteria, runs) {
  if (!same_release(results, runs)) {
    return("The two configurations lead to different releases for the Trusted Institute.")
  }
  limits <- criteria[criteria$run %in% runs & criteria$criterion == "average_risk", ]
  sizes <- criteria[criteria$run %in% runs & criteria$criterion == "class_size", ]
  without_size <- summarize_runs(results)[sizes$without, "release_checksum"]
  paste(
    "The two configurations lead to the same release for the Trusted Institute.",
    if (all(limits$changed_releases == 0) && length(unique(sizes$value)) == 1)
      "The reason is the common class size, because the limits have no effect in this dataset.",
    if (length(unique(without_size)) > 1) "Without the class size, their limits would lead to different releases.")
}

# ---- Sensitivity analysis ------------------------------------------------------------------------

# With the same levels, a stricter requirement never needs less suppression. The number of suppressed
# records can therefore only fall if ARX selects other levels.
describe_less_suppression <- function(runs) {
  change <- diff(runs$required_suppressed_records)
  if (all(change >= 0)) return("In the tested settings, a stricter limit never leads to fewer suppressed records.")
  step <- which.min(change)
  describe <- function(run) {
    sprintf("%s (%s suppressed records; %s)", percent(run$risk_limit), number(run$required_suppressed_records),
            describe_transformation(run))
  }
  sprintf(paste("At %d of the %d steps between the tested limits, the stricter limit leads to fewer suppressed",
                "records. With the same levels, this would not be possible. It only happens because ARX selects other",
                "levels. The largest difference is between %s and %s."),
          sum(change < 0), length(change), describe(runs[step, ]), describe(runs[step + 1, ]))
}

# The first tested limit at which a value differs from the value of the mildest limit.
first_change <- function(runs, column) {
  runs[which(runs[[column]] != runs[[column]][1])[1], ]
}

describe_first_changes <- function(runs) {
  feasible <- first_change(runs, "feasible_combinations")
  release <- first_change(runs, "release_checksum")
  paste(
    if (is.na(feasible$run)) "The number of feasible combinations is the same for all tested limits." else
      sprintf("The first tested limit with fewer feasible combinations is %s (%d instead of %d).",
              percent(feasible$risk_limit), feasible$feasible_combinations, runs$feasible_combinations[1]),
    if (is.na(release$run)) "All tested limits lead to the same release." else
      sprintf("The first tested limit with another release is %s (%s suppressed records; %s).",
              percent(release$risk_limit), number(release$required_suppressed_records),
              describe_transformation(release)))
}

# Compares the runs with the same class size and different limits for the average risk.
describe_limits_for_class_sizes <- function(runs) {
  releases <- tapply(runs$release_checksum, runs$required_min_class_size, function(checksum) length(unique(checksum)))
  different <- names(releases)[releases > 1]
  if (length(different) == 0) return("For every tested class size, both limits lead to the same release.")
  sprintf("The limits lead to different releases for a class size of %s.", enumerate(different))
}

# ---- Statistical utility -------------------------------------------------------------------------

describe_estimation <- function(regression) {
  failed <- regression[regression$status != "estimated", ]
  if (nrow(failed) == 0) {
    return("All regressions converged, and no combination of age and sex determined the outcome.")
  }
  sprintf("Some regressions could not be estimated and have no results: %s.",
          enumerate(sprintf("%s, %s values (%s)", failed$dataset, failed$values, failed$status)))
}

describe_directions <- function(changes) {
  other <- changes[!changes$same_direction %in% c(TRUE, NA), ]
  if (nrow(other) == 0) return("Both associations have the same direction in all releases as in the original dataset.")
  sprintf("The direction of an association differs from the original dataset for %s.",
          enumerate(sprintf("%s in %s", other$term, other$dataset)))
}

describe_largest_change <- function(results, changes) {
  if (all(is.na(changes$relative_change))) return("")
  largest <- changes[which.max(abs(changes$relative_change)), ]
  experiments <- label_runs(results)
  rows <- results$regression[results$regression$term == largest$term, ]
  sprintf(paste("The largest relative change of a coefficient is %s%%. It occurs for %s in the release %s, where the",
                "odds ratio is %.3f instead of %.3f. The larger part of this change results from the %s."),
          signed(100 * largest$relative_change, 1), largest$term, experiments$label[experiments$run == largest$dataset],
          rows$odds_ratio[rows$dataset == largest$dataset & rows$values == "released"],
          rows$odds_ratio[rows$dataset == "original"],
          if (abs(largest$generalization) > abs(largest$suppression)) "generalization" else "suppression")
}

# Interprets the likelihood-ratio test of a quadratic effect of age in the original dataset.
describe_linearity <- function(regression) {
  p <- regression$p_quadratic_age[regression$dataset == "original"][1]
  if (is.na(p)) return("This assumption could not be tested.")
  p_text <- if (p < 0.001) "*p* < 0.001" else sprintf("*p* = %.3f", p)
  if (p < 0.05) {
    sprintf(paste("This is a simplification: in the original dataset, an additional quadratic term for age improves",
                  "the model (likelihood-ratio test, %s)."), p_text)
  } else {
    sprintf(paste("In the original dataset, an additional quadratic term for age does not improve the model",
                  "significantly (likelihood-ratio test, %s). This does not prove that the assumption is correct."),
            p_text)
  }
}
