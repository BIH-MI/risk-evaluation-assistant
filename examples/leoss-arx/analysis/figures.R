# Figures of the analysis. Each function returns a plot, its size in inches, a short title and a legend.
# All values come from the result files. The title and the legend are not part of the image, because
# journals print them as a separate caption.

library(ggplot2)
library(patchwork)

FIGURES <- "output/figures"

# Journals such as those of PLOS accept figures with a width of up to 7.5 inches and text of at
# least 8 points in Arial. Other systems use their standard font without serifs.
FULL_WIDTH <- 7.5
TEXT_SIZE <- 8
FONT <- if ("Arial" %in% systemfonts::system_fonts()$family) "Arial" else "sans"

INK <- "#191919"
MUTED <- "#666666"
GRID <- "#e7e7e7"

# Each configuration has one color and one shape in all figures, so that the figures can also be
# read without colors. If both configurations have the same result, the circle is drawn on the square.
CONFIGURATIONS <- c(el_emam = "El Emam", sphn = "SPHN")
COLORS <- c("El Emam" = "#257de0", "SPHN" = "#f47230")
SHAPES <- c("El Emam" = 21, "SPHN" = 22)

theme_set(
  theme_minimal(base_size = TEXT_SIZE + 1, base_family = FONT) +
    theme(
      text = element_text(color = INK),
      axis.text = element_text(color = MUTED, size = TEXT_SIZE),
      axis.title = element_text(size = TEXT_SIZE),
      legend.text = element_text(size = TEXT_SIZE),
      legend.title = element_blank(),
      legend.position = "top",
      legend.margin = margin(0, 0, 0, 0),
      panel.grid.major = element_line(color = GRID, linewidth = 0.3),
      panel.grid.minor = element_blank(),
      plot.background = element_rect(fill = "white", color = NA),
      plot.tag = element_text(face = "bold", size = TEXT_SIZE + 3),
      strip.text = element_text(face = "bold", size = TEXT_SIZE + 1, hjust = 0)))
update_geom_defaults("text", list(family = FONT, size = TEXT_SIZE / .pt, color = INK))

percent <- function(share, digits = 2) {
  paste0(formatC(100 * share, digits = digits, format = "f", drop0trailing = TRUE), "%")
}

number <- function(value) {
  formatC(value, format = "d", big.mark = ",")
}

# Adds short names and the achieved risk in the metric that REA limits.
label_runs <- function(results) {
  experiments <- results$experiments
  configuration <- CONFIGURATIONS[sub("^.*?_(el_emam|sphn)$", "\\1", experiments$run)]
  experiments$configuration <- factor(configuration, CONFIGURATIONS)
  label <- paste0(experiments$scenario_name, ", ", configuration)
  experiments$label <- factor(label, rev(label))
  experiments$average <- experiments$risk_metric == "AVERAGE"
  experiments$achieved <- ifelse(experiments$average, experiments$average_risk, experiments$maximum_risk)
  experiments
}

# Some figures show identical releases only once, so that they do not suggest a difference.
unique_releases <- function(results) {
  experiments <- label_runs(results)
  checksum <- results$verification$release_checksum[match(experiments$run, results$verification$dataset)]
  experiments$shared <- duplicated(checksum) | duplicated(checksum, fromLast = TRUE)
  experiments$release_label <- ifelse(experiments$shared, paste0(experiments$scenario_name, ", both configurations"),
                                      as.character(experiments$label))
  experiments[!duplicated(checksum), ]
}

# ---- Figure 1: workflow --------------------------------------------------------------------------

workflow_figure <- function(results) {
  lanes <- data.frame(
    y = 4:1,
    name = c("REA", "Researcher", "ARX", "R"),
    task = c("risk assessment", "preparation", "anonymization", "independent\nevaluation"))
  boxes <- data.frame(
    x = c(1:3, 1:3, 2, 1:3),
    y = c(4, 4, 4, 3, 3, 3, 2, 1, 1, 1),
    half_width = c(rep(0.44, 6), 1.44, rep(0.44, 3)),
    title = c("Attribute assessment", "Anonymization requirements", "Contextual risk assessment",
              "Modified LEOSS dataset", "Manual transfer", "Researcher-defined settings",
              "Anonymization",
              "Privacy verification", "Statistical utility", "Sensitivity analysis"),
    text = c("direct identifiers,\nquasi-identifiers",
             "risk limit, risk metric,\nminimum class size",
             "impact of a disclosure,\nprobability of an attack",
             sprintf("%s records,\n%d attributes", number(results$original$records), nrow(results$attributes)),
             "no technical interface\nbetween REA and ARX",
             "generalization levels,\nsuppression limit, loss metric",
             sprintf(paste0("transformation with the lowest information loss for each requirement\n",
                            "(%d primary runs, %d releases)"),
                     nrow(results$requirements), nrow(results$verification)),
             "class sizes and risks of\nthe released records",
             "logistic regression before\nand after anonymization",
             "other risk limits\nand class sizes"))
  half_height <- 0.33
  arrow_from <- function(x, y, xend, yend) data.frame(x, y, xend, yend)
  arrows <- rbind(
    arrow_from(1.44, 4, 1.56, 4),
    arrow_from(2.56, 4, 2.44, 4),
    arrow_from(1, 3 + half_height, 1, 4 - half_height),
    arrow_from(2, 4 - half_height, 2, 3 + half_height),
    arrow_from(1:3, 3 - half_height, 1:3, 2 + half_height),
    arrow_from(1:3, 2 - half_height, 1:3, 1 + half_height))
  labels <- data.frame(x = c(1.03, 1.03), y = c(3.5, 2.5), text = c("metadata only", "records"))
  plot <- ggplot() +
    geom_rect(data = lanes, aes(xmin = -0.12, xmax = 3.52, ymin = y - 0.42, ymax = y + 0.42), fill = "#f2f2f2") +
    geom_text(data = lanes, aes(-0.06, y + 0.17, label = name), hjust = 0, fontface = "bold", size = 9 / .pt) +
    geom_text(data = lanes, aes(-0.06, y + 0.04, label = task), hjust = 0, vjust = 1, color = MUTED,
              lineheight = 0.95) +
    geom_segment(data = arrows, aes(x, y, xend = xend, yend = yend), color = INK, linewidth = 0.4,
                 arrow = arrow(length = unit(0.07, "inches"), type = "closed")) +
    geom_rect(data = boxes, aes(xmin = x - half_width, xmax = x + half_width,
                                ymin = y - half_height, ymax = y + half_height),
              fill = "white", color = MUTED, linewidth = 0.4) +
    geom_text(data = boxes, aes(x, y + 0.17, label = title), fontface = "bold") +
    geom_text(data = boxes, aes(x, y - 0.09, label = text), lineheight = 0.95) +
    geom_text(data = labels, aes(x, y, label = text), hjust = 0, color = MUTED) +
    scale_x_continuous(expand = expansion(0)) + scale_y_continuous(expand = expansion(0)) +
    theme_void(base_family = FONT) + theme(plot.margin = margin(4, 4, 4, 4))
  list(plot = plot, width = FULL_WIDTH, height = 4.6,
       title = "Workflow from the risk assessment in REA to the evaluation in R",
       legend = paste(
         "REA assesses the attributes and the context of a release and determines the requirements. A person transfers",
         "them to ARX, because the two programs are not connected. The researcher chooses the settings that REA does",
         "not determine. For each requirement, ARX selects the transformation with the lowest information loss. R",
         "reads the releases and evaluates them without ARX. The sensitivity analysis repeats the anonymization with",
         "other requirements."))
}

# ---- Figure 2: recommended and achieved risk -----------------------------------------------------

# Shows the limit as a vertical bar and the achieved risk as a filled circle or square.
risk_chart <- function(experiments, title, axis, bar_height) {
  experiments$configuration <- factor(experiments$configuration, rev(CONFIGURATIONS))
  ggplot(experiments, aes(y = configuration)) +
    geom_segment(aes(x = achieved, xend = risk_threshold), color = MUTED, linewidth = 0.4) +
    geom_tile(aes(x = risk_threshold), width = 0.012 * max(experiments$risk_threshold), height = bar_height,
              fill = INK) +
    geom_point(aes(x = achieved, fill = configuration, shape = configuration), size = 3.2, color = "white") +
    scale_x_continuous(axis, labels = percent, limits = c(0, NA), expand = expansion(c(0, 0.04))) +
    scale_y_discrete(expand = expansion(add = 0.7)) +
    scale_fill_manual(values = COLORS) + scale_shape_manual(values = SHAPES) + labs(title = title, y = NULL) +
    theme(legend.position = "none", panel.grid.major.y = element_blank(), axis.text.y = element_text(color = INK),
          plot.title = element_text(size = TEXT_SIZE + 1, face = "bold"))
}

# Marks the highest average risk that is possible in classes of at least k records.
class_size_bound <- function(experiments) {
  k <- min(experiments$min_class_size)
  list(geom_vline(xintercept = 1 / k, linetype = "dotted", color = INK, linewidth = 0.4),
       annotate("text", x = 1 / k, y = 0.4, hjust = 1.05, vjust = 0, color = MUTED,
                label = sprintf("1/%d = %s", k, percent(1 / k))))
}

risk_figure <- function(results) {
  experiments <- label_runs(results)
  average <- experiments[experiments$average, ]
  maximum <- experiments[!experiments$average, ]
  values <- function(data) {
    columns <- c("Limit", "Achieved", "Difference in\npercentage points")
    text <- c(percent(data$risk_threshold), percent(data$achieved),
              sprintf("%.2f", 100 * (data$risk_threshold - data$achieved)))
    rows <- factor(rep(data$configuration, 3), rev(CONFIGURATIONS))
    ggplot(mapping = aes(factor(rep(columns, each = nrow(data)), columns), rows, label = text)) +
      geom_text() + scale_x_discrete(position = "top") + scale_y_discrete(expand = expansion(add = 0.7)) +
      theme_void(base_family = FONT) + theme(axis.text.x.top = element_text(size = TEXT_SIZE, color = MUTED))
  }
  # The words explain the two markers once. They are placed above the first row.
  explanation <- annotate("text", x = c(average$achieved[1], average$risk_threshold[1]), y = 2.5,
                          label = c("Achieved", "Limit"), hjust = c(0.2, 0.8))
  plot <- risk_chart(average, "Trusted Institute: average risk of all records", "Average risk", 0.45) +
    class_size_bound(average) + explanation + values(average) +
    risk_chart(maximum, "Open Data Release: maximum risk of a single record", "Maximum risk", 0.45) + values(maximum) +
    plot_layout(ncol = 2, widths = c(3, 2)) + plot_annotation(tag_levels = list(c("A", "", "B", "")))
  list(plot = plot, width = FULL_WIDTH, height = 3.3,
       title = "Recommended limits and achieved re-identification risks",
       legend = sprintf(paste(
         "(A) Average risk of the releases for the Trusted Institute. (B) Maximum risk of the open data releases. The",
         "two measures have different meanings and must not be compared with each other. Vertical bars show the limits",
         "recommended by REA. Circles (El Emam) and squares (SPHN) show the risks calculated from the released",
         "records. The dotted line marks the highest average risk that is possible in classes of at least %d records."),
         min(average$min_class_size)))
}

# ---- Figure 3: suppression and information loss --------------------------------------------------

# Shows one value of each primary run as a bar with a label.
cost_chart <- function(experiments, value, text, axis) {
  ggplot(experiments, aes(value, label, fill = configuration)) +
    geom_col(width = 0.55) +
    geom_text(aes(label = text), hjust = 0, nudge_x = 0.02 * max(value)) +
    # The additional space is for the labels next to the bars.
    scale_x_continuous(axis, expand = expansion(c(0, 0.45))) +
    scale_fill_manual(values = COLORS) + labs(y = NULL) +
    theme(legend.position = "none", panel.grid.major = element_blank(), axis.text.y = element_text(color = INK),
          plot.margin = margin(4, 12, 4, 4))
}

suppression_chart <- function(experiments) {
  cost_chart(experiments, experiments$suppressed_percent,
             sprintf("%s (%.2f%%)", number(experiments$suppressed_records), experiments$suppressed_percent),
             "Suppressed records in % of the original records")
}

loss_chart <- function(experiments) {
  cost_chart(experiments, experiments$information_loss, sprintf("%.3f", experiments$information_loss),
             "Information loss (0 = none, 1 = complete)") + theme(axis.text.y = element_blank())
}

loss_figure <- function(results) {
  experiments <- label_runs(results)
  plot <- suppression_chart(experiments) + loss_chart(experiments) + plot_annotation(tag_levels = "A")
  list(plot = plot, width = FULL_WIDTH, height = 2.1,
       title = "Suppressed records and information loss of the four primary runs",
       legend = sprintf(paste(
         "(A) Number and share of the %s original records that ARX suppressed. (B) Information loss according to the",
         "loss metric of ARX. It combines the generalization of the quasi-identifiers with the suppression of records.",
         "It has no unit and is not the percentage of utility that is lost."), number(results$original$records)))
}

# Figures 2 and 3 as one figure for a publication.
combined_figure <- function(results) {
  experiments <- label_runs(results)
  average <- experiments[experiments$average, ]
  maximum <- experiments[!experiments$average, ]
  # The limits are above and the achieved risks below the markers, because they can be close together.
  labels <- list(
    geom_text(aes(x = risk_threshold, label = paste("Limit", percent(risk_threshold))), vjust = -1.2, hjust = 0.85),
    geom_text(aes(x = achieved, label = percent(achieved)), vjust = 2.1))
  plot <- (risk_chart(average, NULL, "Average risk, Trusted Institute", 0.25) + class_size_bound(average) + labels) +
    (risk_chart(maximum, NULL, "Maximum risk, Open Data Release", 0.25) + labels) +
    suppression_chart(experiments) + loss_chart(experiments) +
    plot_layout(ncol = 2) + plot_annotation(tag_levels = "A")
  list(plot = plot, width = FULL_WIDTH, height = 4,
       title = "Re-identification risk and cost of the anonymization in the four primary runs",
       legend = sprintf(paste(
         "(A) Average risk of the releases for the Trusted Institute. (B) Maximum risk of the open data releases. The",
         "two measures have different meanings and must not be compared with each other. Vertical bars show the limits",
         "recommended by REA. Circles (El Emam) and squares (SPHN) show the risks calculated from the released",
         "records. The dotted line marks the highest average risk that is possible in classes of at least %d records.",
         "(C) Number and share of the %s original records that were suppressed. (D) Information loss according to the",
         "loss metric of ARX. It has no unit and is not the percentage of utility that is lost."),
         min(average$min_class_size), number(results$original$records)))
}

# ---- Figure 4: generalization levels -------------------------------------------------------------

ATTRIBUTES <- c(age = "Age at diagnosis", sex = "Sex", diagnosis_date = "Date of diagnosis")

# Position of each level in its hierarchy. The order in candidates.csv is that of Hierarchies.java.
hierarchy_levels <- function(results) {
  quasi <- quasi_identifiers(results$attributes)
  do.call(rbind, lapply(seq_len(nrow(quasi)), function(i) {
    names <- unique(results$candidates[[quasi$level_column[i]]])
    data.frame(hierarchy = quasi$hierarchy[i], name = names, level = seq_along(names) - 1,
               highest = length(names) - 1)
  }))
}

describe_level <- function(name) {
  name <- sub(" years", "-year groups", name)
  paste0(toupper(substr(name, 1, 1)), substring(name, 2))
}

# Each attribute has its own color. The lightest shade is level 0 and the darkest the highest level.
LEVEL_COLORS <- list(
  age = c("#f3f8f5", "#7fb99b"), sex = c("#f6f6f6", "#a6a6a6"), diagnosis_date = c("#f7f4fa", "#b39ccb"))

levels_figure <- function(results) {
  experiments <- label_runs(results)
  runs <- results$runs[match(experiments$run, results$runs$run), ]
  levels <- hierarchy_levels(results)
  cells <- do.call(rbind, lapply(names(ATTRIBUTES), function(hierarchy) {
    known <- levels[levels$hierarchy == hierarchy, ]
    name <- experiments[[paste0(hierarchy, "_level")]]
    level <- known$level[match(name, known$name)]
    shades <- colorRampPalette(LEVEL_COLORS[[hierarchy]])(nrow(known))
    data.frame(label = experiments$label, attribute = ATTRIBUTES[[hierarchy]], name = describe_level(name),
               position = sprintf("level %d of %d, loss %.3f", level, known$highest[1],
                                  runs[[paste0(hierarchy, "_loss")]]),
               shade = shades[level + 1])
  }))
  cells$attribute <- factor(cells$attribute, ATTRIBUTES)
  plot <- ggplot(cells, aes(attribute, label)) +
    geom_tile(aes(fill = shade), color = "white", linewidth = 1.2) +
    geom_text(aes(label = name), fontface = "bold", vjust = -0.35, size = 9 / .pt) +
    geom_text(aes(label = position), vjust = 1.35) +
    scale_x_discrete(position = "top") + scale_fill_identity() + labs(x = NULL, y = NULL) +
    theme(panel.grid.major = element_blank(), axis.text = element_text(color = INK),
          axis.text.x.top = element_text(face = "bold"))
  list(plot = plot, width = FULL_WIDTH, height = 2.6,
       title = "Selected generalization levels of the quasi-identifiers",
       legend = paste(
         "Each attribute has its own color. A darker shade means a higher level of the same attribute, from level 0",
         "(exact value) to the highest level (removed). The levels of different attributes are not comparable. The",
         "loss is the mean loss of the attribute alone. It includes the suppressed records, so that exact values also",
         "have a small loss."))
}

# ---- Figure 5: privacy-utility trade-off ---------------------------------------------------------

# A combination is on the Pareto frontier if no other one is better in one value and at least equal in
# the other. Combinations with equal values do not exclude each other.
is_on_frontier <- function(loss, risk) {
  vapply(seq_along(loss), function(i) {
    at_least_equal <- loss <= loss[i] + TOLERANCE & risk <= risk[i] + TOLERANCE
    better <- loss < loss[i] - TOLERANCE | risk < risk[i] - TOLERANCE
    !any(at_least_equal & better)
  }, logical(1))
}

# Marks the results of the two configurations at the positions x and y. If both have the same result,
# the circle is smaller and drawn on the square, so that both stay visible.
configuration_points <- function(data, size) {
  data <- data[order(data$configuration, decreasing = TRUE), ]
  shared <- duplicated(data[c("x", "y")]) | duplicated(data[c("x", "y")], fromLast = TRUE)
  data$size <- size * ifelse(shared, ifelse(data$configuration == "SPHN", 1.3, 0.65), 1)
  list(geom_point(data = data, aes(x, y, fill = configuration, shape = configuration), size = data$size,
                  color = "white", stroke = 0.4),
       scale_fill_manual(values = COLORS), scale_shape_manual(values = SHAPES))
}

tradeoff_figure <- function(results) {
  experiments <- label_runs(results)
  feasible <- results$candidates[results$candidates$feasible == "yes", ]
  releases <- split(feasible[c("release_checksum", "information_loss")], feasible$run)
  # Two configurations share a panel only if all their feasible releases are the same.
  first <- vapply(experiments$run, function(run) {
    same <- vapply(experiments$run, function(other) {
      isTRUE(all.equal(releases[[run]], releases[[other]], check.attributes = FALSE, tolerance = TOLERANCE))
    }, logical(1))
    experiments$run[same & experiments$risk_metric == experiments$risk_metric[experiments$run == run]][1]
  }, character(1))

  risk_range <- range(c(1, feasible$average_risk, feasible$maximum_risk))
  panel <- function(run) {
    shown <- experiments[first == run, ]
    points <- feasible[feasible$run == run, ]
    points$risk <- if (shown$average[1]) points$average_risk else points$maximum_risk
    frontier <- points[is_on_frontier(points$information_loss, points$risk), ]
    frontier <- frontier[order(frontier$information_loss), ]
    selected <- points[points$selected == "yes", ]
    limits <- data.frame(value = shown$risk_threshold, label = paste("Limit", percent(shown$risk_threshold)))
    if (nrow(limits) > 1) limits$label <- paste0(limits$label, " (", shown$configuration, ")")
    ggplot(points, aes(information_loss, risk)) +
      geom_hline(data = limits, aes(yintercept = value), linetype = "dashed", color = INK, linewidth = 0.4) +
      geom_text(data = limits, aes(1, value, label = label), hjust = 1, vjust = if (nrow(limits) > 1) 1.5 else -0.6) +
      geom_step(data = frontier, color = INK, linewidth = 0.4) +
      # Circles without a fill also show combinations that overlap.
      geom_point(shape = 1, color = MUTED, size = 1.5, stroke = 0.4) +
      geom_point(data = frontier, color = INK, size = 1.4) +
      geom_text(data = tail(frontier, 1), label = "Pareto frontier", hjust = 1.1) +
      configuration_points(data.frame(configuration = shown$configuration, x = selected$information_loss,
                                      y = selected$risk), 3.4) +
      geom_text(data = selected, label = "Selected", hjust = 0.35, vjust = -1.9) +
      scale_x_continuous("Information loss", limits = c(0, 1), breaks = seq(0, 1, 0.25), labels = format) +
      scale_y_log10(if (shown$average[1]) "Average risk" else "Maximum risk", labels = percent, limits = risk_range,
                    breaks = 10^(-6:0)) +
      labs(title = shown$scenario_name[1],
           subtitle = sprintf("%s\n%d of %d combinations are feasible",
                              if (nrow(shown) > 1) "Both configurations" else shown$configuration, nrow(points),
                              results$settings$combinations_of_levels)) +
      theme(legend.position = "none", plot.title = element_text(size = TEXT_SIZE + 1, face = "bold"),
            plot.subtitle = element_text(size = TEXT_SIZE, color = MUTED))
  }
  panels <- lapply(unique(first), panel)
  columns <- if (length(panels) == 4) 2 else length(panels)
  plot <- wrap_plots(panels, ncol = columns) + plot_annotation(tag_levels = "A")
  list(plot = plot, width = FULL_WIDTH, height = if (columns == 2) 6 else 3.3,
       title = "Risk and information loss of all feasible combinations of generalization levels",
       legend = sprintf(paste(
         "Each requirement was evaluated with all %d combinations. Each circle is one feasible combination after the",
         "necessary suppression. Combinations without a release have no risk and no loss and are not shown. The dashed",
         "lines are the limits recommended by REA. The black dots and the line form the Pareto frontier: no other",
         "combination is better in one of the two values and at least equal in the other. Blue circles (El Emam) and",
         "orange squares (SPHN) mark the combination that ARX selected, which has the lowest information loss and not",
         "the lowest risk.%s The risk has a logarithmic scale."),
         results$settings$combinations_of_levels,
         if (length(panels) < nrow(experiments)) paste(
           " Configurations share a panel if all their feasible releases contain the same records.") else ""))
}

# ---- Figure 6: sensitivity to the requirements ---------------------------------------------------

# Groups neighboring settings with the same selected levels. The limits of a group are in the middle
# between two tested settings, because the exact value of the change is not known.
level_bands <- function(data, axis_limits) {
  data <- data[!duplicated(data$x), ]
  data <- data[order(data$x), ]
  levels <- describe_transformation(data)
  group <- cumsum(c(TRUE, levels[-1] != levels[-length(levels)]))
  middle <- sqrt(head(data$x, -1) * tail(data$x, -1))
  borders <- c(axis_limits[1], middle[diff(group) > 0], axis_limits[2])
  bands <- data.frame(xmin = head(borders, -1), xmax = tail(borders, -1))
  bands[seq_len(nrow(bands)) %% 2 == 0, ]
}

sensitivity_figure <- function(results) {
  experiments <- label_runs(results)
  runs <- summarize_runs(results)
  runs$suppressed <- runs$required_suppressed_records / results$original$records
  runs$achieved <- ifelse(runs$risk_metric == "AVERAGE", runs$average_risk, runs$maximum_risk)
  runs <- runs[runs$analysis %in% c("maximum_risk", "average_risk", "class_size"), ]

  # The columns of the figure. Stricter requirements are always on the right.
  risk_limits <- range(runs$risk_limit) * c(0.75, 1.33)
  size_limits <- range(runs$required_min_class_size[runs$analysis == "class_size"]) * c(0.85, 1.18)
  risk_axis <- function(title) {
    scale_x_continuous(title, transform = scales::transform_compose("log10", "reverse"), labels = percent,
                       limits = rev(risk_limits), breaks = c(1, 0.3, 0.1, 0.03, 0.01), expand = expansion(0))
  }
  axes <- list(
    maximum_risk = risk_axis("Limit for the maximum risk"),
    average_risk = risk_axis("Limit for the average risk"),
    class_size = scale_x_log10("Minimum class size", limits = size_limits, breaks = c(2, 3, 5, 10, 20, 50),
                               expand = expansion(0)))
  # The rows of the figure. All panels of a row have the same scale.
  scale_of <- function(column, ...) list(expand_limits(y = range(runs[[column]], na.rm = TRUE)), ...)
  rows <- list(
    achieved = scale_of("achieved", scale_y_log10("Achieved risk", labels = percent)),
    suppressed = scale_of("suppressed", scale_y_continuous("Suppressed\nrecords", labels = percent)),
    information_loss = scale_of("information_loss", scale_y_continuous("Information\nloss")),
    feasible_combinations = scale_of("feasible_combinations", expand_limits(y = 0),
                                     scale_y_continuous("Feasible\ncombinations")))

  panel <- function(row, column) {
    data <- runs[runs$analysis == column, ]
    data$x <- data[[if (column == "class_size") "required_min_class_size" else "risk_limit"]]
    data$y <- data[[row]]
    # The runs with a requirement of REA. In the last column, both configurations have the same point.
    metric <- if (column == "maximum_risk") "MAXIMUM" else "AVERAGE"
    primary <- experiments[experiments$risk_metric == metric, c("risk_threshold", "min_class_size", "configuration")]
    rea <- merge(data, primary, by.x = c("risk_limit", "required_min_class_size"),
                 by.y = c("risk_threshold", "min_class_size"))

    # The function I() refers to the height of the panel and not to the values of the axis.
    plot <- ggplot(data, aes(x, y)) +
      geom_rect(data = level_bands(data, if (column == "class_size") size_limits else risk_limits),
                aes(xmin = xmin, xmax = xmax, ymin = I(0), ymax = I(1)), inherit.aes = FALSE, fill = "#efefef")
    if (row == "achieved" && column != "class_size") {
      plot <- plot + geom_abline(slope = -1, linetype = "dashed", color = INK, linewidth = 0.4) +
        annotate("text", x = 0.3, y = 0.85, label = "Limit", hjust = 0)
    }
    plot <- plot + geom_point(color = MUTED, size = 1.4) + configuration_points(rea, 2.5) +
      guides(fill = guide_legend(override.aes = list(size = 2.5))) +
      axes[[column]] + rows[[row]] +
      theme(plot.margin = margin(3, 5, 3, 3), panel.grid.major.x = element_blank(),
            axis.title.x = element_text(margin = margin(t = 6)))
    if (column != "maximum_risk") plot <- plot + theme(axis.text.y = element_blank(), axis.title.y = element_blank())
    if (row != tail(names(rows), 1)) plot <- plot + theme(axis.text.x = element_blank(), axis.title.x = element_blank())
    plot
  }
  panels <- lapply(names(rows), function(row) lapply(names(axes), function(column) panel(row, column)))
  plot <- wrap_plots(do.call(c, panels), ncol = length(axes)) + plot_layout(guides = "collect") +
    plot_annotation(tag_levels = list(c("A", "B", "C", rep("", length(axes) * (length(rows) - 1))))) &
    theme(legend.position = "bottom")
  class_size_limits <- sort(unique(runs$risk_limit[runs$analysis == "class_size"]), decreasing = TRUE)
  list(plot = plot, width = FULL_WIDTH, height = 6,
       title = "Sensitivity of the results to the risk limits and class sizes",
       legend = sprintf(paste(
         "(A) Limits for the maximum risk. (B) Limits for the average risk with a class size of %d. (C) Class sizes",
         "with a limit of %s for the average risk. Requirements become stricter from left to right. Every point is a",
         "separate run of ARX. The results between the points are not known. Blue circles (El Emam) and orange squares",
         "(SPHN) mark the requirements of REA. Neighboring settings with the same background have the same selected",
         "levels. The achieved risk is the maximum risk in A and the average risk in B and C. The dashed line shows",
         "where it would equal the limit. Feasible combinations are counted out of %d."),
         min(runs$required_min_class_size[runs$analysis == "average_risk"]),
         paste(percent(class_size_limits), collapse = " or "), results$settings$combinations_of_levels))
}

# ---- Figure 7: distribution of the class sizes ---------------------------------------------------

class_size_figure <- function(results) {
  shown <- unique_releases(results)
  labels <- c(original = "Original dataset", setNames(shown$release_label, shown$run))
  sizes <- results$class_sizes[results$class_sizes$dataset %in% names(labels), ]
  sizes$share <- ave(sizes$records, sizes$dataset, FUN = function(records) cumsum(records) / sum(records))
  # Every line starts at 0% above the smallest class size.
  smallest <- sizes[!duplicated(sizes$dataset), ]
  smallest$share <- 0
  sizes <- rbind(smallest, sizes)
  sizes$label <- factor(labels[sizes$dataset], labels)
  colors <- setNames(c(MUTED, ifelse(shown$shared, INK, COLORS[as.character(shown$configuration)])), labels)
  lines <- setNames(rep(c("dotted", "solid", "longdash", "dashed"), length.out = length(labels)), labels)
  required <- data.frame(size = unique(shown$min_class_size))
  # The labels of neighboring class sizes are placed on different sides of their lines.
  required$side <- rep(c(1.15, -0.15), length.out = nrow(required) + 1)[-1]
  plot <- ggplot(sizes, aes(class_size, share)) +
    geom_vline(data = required, aes(xintercept = size), color = MUTED, linewidth = 0.3) +
    geom_text(data = required, aes(size, 0.93, label = paste("k =", size), hjust = side)) +
    geom_step(aes(color = label, linetype = label), linewidth = 0.6) +
    scale_x_log10("Class size", breaks = c(1, 3, 10, 30, 100, 300, 1000)) +
    scale_y_continuous("Records in classes of at most this size", labels = percent) +
    scale_color_manual(values = colors) + scale_linetype_manual(values = lines) +
    guides(color = guide_legend(nrow = 2)) +
    theme(legend.key.width = unit(0.35, "inches"), legend.key.height = unit(0.17, "inches"))
  list(plot = plot, width = 5.2, height = 3.5,
       title = "Equivalence class sizes before and after the anonymization",
       legend = paste(
         "Each line shows the share of records, and not of classes, that belong to a class of at most the size on the",
         "horizontal axis. A line further to the right means larger classes and lower risks. The vertical lines mark",
         "the required minimum class sizes k. The horizontal axis is logarithmic."))
}

# ---- Figure 8: logistic regression ---------------------------------------------------------------

TERMS <- c(age = "Age, per 10 years", sex = "Male sex (reference: female)")

regression_figure <- function(results) {
  shown <- unique_releases(results)
  labels <- c(original = "Original dataset", setNames(shown$release_label, shown$run))
  estimates <- results$regression[results$regression$dataset %in% names(labels), ]
  estimates$label <- factor(labels[estimates$dataset], rev(labels))
  estimates$term <- factor(TERMS[estimates$term], TERMS)
  # The order within a dataset is reversed, because the vertical axis starts at the bottom.
  estimates$values <- factor(estimates$values, c("released", "original"), c("Released values", "Original values"))
  position <- position_dodge(0.6)
  plot <- ggplot(estimates, aes(odds_ratio, label, shape = values)) +
    geom_vline(xintercept = 1, color = INK, linewidth = 0.4) +
    geom_linerange(aes(xmin = lower, xmax = upper), position = position, color = MUTED, linewidth = 0.4, na.rm = TRUE) +
    geom_point(position = position, size = 2, fill = "white", color = INK, na.rm = TRUE) +
    geom_text(data = estimates[is.na(estimates$odds_ratio), ], aes(x = 1), label = "not estimated", hjust = -0.1,
              position = position) +
    facet_wrap(~term, scales = "free_x") +
    scale_shape_manual(values = c("Original values" = 21, "Released values" = 19)) +
    guides(shape = guide_legend(reverse = TRUE)) +
    scale_x_log10("Odds ratio with 95% confidence interval") + labs(y = NULL) +
    theme(axis.text.y = element_text(color = INK), panel.grid.major.y = element_blank())
  list(plot = plot, width = FULL_WIDTH, height = 2.9,
       title = "Association of age and sex with a documented critical phase",
       legend = paste(
         "Odds ratios of a logistic regression with both variables. Open circles use the original values, for the",
         "releases only of the retained records. Filled circles use the released values, with the midpoint of each age",
         "group. The change from the original dataset to an open circle is the effect of suppression. The change from",
         "an open to a filled circle is the effect of generalization. The vertical line marks an odds ratio of 1 (no",
         "association). The axes are logarithmic and differ between the two parts. The data are partly artificial, so",
         "that the estimates have no clinical meaning."))
}

# ---- Export --------------------------------------------------------------------------------------

create_figures <- function(results) {
  list(
    figure_1_workflow = workflow_figure(results),
    figure_2_risk = risk_figure(results),
    figure_3_loss = loss_figure(results),
    figure_4_generalization = levels_figure(results),
    figure_5_tradeoff = tradeoff_figure(results),
    figure_6_sensitivity = sensitivity_figure(results),
    figure_7_class_sizes = class_size_figure(results),
    figure_8_regression = regression_figure(results))
}

# Writes each figure as PDF and SVG, which can be enlarged without loss, and as PNG and TIFF with 600
# dpi. The TIFF files have the format that PLOS journals require (LZW compression, RGB, white background).
save_figures <- function(figures) {
  dir.create(FIGURES, recursive = TRUE, showWarnings = FALSE)
  for (name in names(figures)) {
    figure <- figures[[name]]
    file <- function(extension) file.path(FIGURES, paste0(name, ".", extension))
    # The standard PDF device of R does not embed fonts. These two devices do.
    if (capabilities("aqua")) {
      quartz(type = "pdf", file = file("pdf"), width = figure$width, height = figure$height, bg = "white")
    } else {
      cairo_pdf(file("pdf"), width = figure$width, height = figure$height, bg = "white")
    }
    print(figure$plot)
    dev.off()
    save_as <- function(extension, device, ...) {
      ggsave(file(extension), figure$plot, device, width = figure$width, height = figure$height, bg = "white", ...)
    }
    save_as("svg", svglite::svglite)
    save_as("png", ragg::agg_png, dpi = 600)
    save_as("tif", ragg::agg_tiff, dpi = 600, compression = "lzw")
  }
}
