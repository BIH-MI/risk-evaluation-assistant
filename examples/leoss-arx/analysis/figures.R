# Figures of the analysis. Each function returns a plot, its size in inches and its caption. All
# values come from the result files. The figures contain no titles, because journals place the
# caption separately.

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
# read without colors.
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
  content <- results$verification$release_checksum
  experiments$shared <- duplicated(content) | duplicated(content, fromLast = TRUE)
  experiments$release_label <- ifelse(experiments$shared, paste0(experiments$scenario_name, ", both configurations"),
                                      as.character(experiments$label))
  experiments[!duplicated(content), ]
}

# ---- Figure 1: workflow --------------------------------------------------------------------------

workflow_figure <- function(results) {
  attributes <- results$attributes
  lanes <- data.frame(
    y = 4:1,
    name = c("REA", "This example", "ARX", "R"),
    task = c("determines the\nrequirements", "provides the\ninput of ARX", "anonymizes\nthe records",
             "evaluates the\nresults of ARX"))
  boxes <- data.frame(
    x = rep(1:3, times = 4),
    y = rep(4:1, each = 3),
    title = c("Attribute assessment", "Contextual risk assessment", "Requirements",
              "Modified LEOSS dataset", "Settings of the researcher", "Configuration files",
              "Anonymized datasets", "Selected transformation", "Privacy criteria",
              "Privacy verification", "Statistical utility", "Sensitivity analysis"),
    text = c(sprintf("%d direct identifier,\n%d quasi-identifiers",
                     sum(attributes$direct_identifier == "yes"), sum(attributes$quasi_identifier == "yes")),
             "release model, accepted risk,\nprobability of an attack",
             "risk limit, risk metric,\nminimum class size",
             sprintf("%s records,\n%d attributes", number(results$original$records), nrow(attributes)),
             paste0("generalization levels, loss\nmetric, suppression up to ",
                    percent(results$settings$suppression_limit)),
             "requirements.csv,\nattributes.csv",
             sprintf("%d releases, one for\neach requirement", nrow(results$requirements)),
             sprintf("lowest information loss of\n%d combinations of levels", results$settings$combinations_of_levels),
             "k-anonymity,\nlimit for the average risk",
             "class sizes and risks\nof the released records",
             "logistic regression before\nand after anonymization",
             sprintf("all combinations of levels,\n%d other requirements", sum(results$runs$analysis != "primary"))))
  half_width <- 0.44
  half_height <- 0.33
  arrow_between <- function(x, y, xend, yend) data.frame(x, y, xend, yend)
  arrows <- rbind(
    arrow_between(1:2 + half_width, 4, 2:3 - half_width, 4),
    arrow_between(3:2 - half_width, 2, 2:1 + half_width, 2),
    arrow_between(1, 3 + half_height, 1, 4 - half_height),
    arrow_between(3, 4 - half_height, 3, 3 + half_height),
    arrow_between(2:3, 3 - half_height, 2:3, 2 + half_height),
    arrow_between(1.75, 2.5, 1.75, 2 + half_height),
    arrow_between(1, 2 - half_height, 1, 1 + half_height),
    arrow_between(2:3, 1.5, 2:3, 1 + half_height))
  # Bends of the arrows that connect boxes in different columns.
  lines <- rbind(
    arrow_between(1.25, 3 - half_height, 1.25, 2.5),
    arrow_between(1.25, 2.5, 1.75, 2.5),
    arrow_between(1, 1.5, 2, 1.5),
    arrow_between(2.25, 2 - half_height, 2.25, 1.5),
    arrow_between(2.25, 1.5, 3, 1.5))
  labels <- data.frame(x = c(1.03, 3.03, 1.5, 2.62), y = c(3.5, 3.5, 2.57, 1.57), hjust = c(0, 0, 0.5, 0.5),
                       text = c("columns only", "copied by hand", "records", "further runs"))
  plot <- ggplot() +
    geom_rect(data = lanes, aes(xmin = -0.12, xmax = 3.52, ymin = y - 0.42, ymax = y + 0.42), fill = "#f2f2f2") +
    geom_text(data = lanes, aes(-0.06, y + 0.17, label = name), hjust = 0, fontface = "bold", size = 9 / .pt) +
    geom_text(data = lanes, aes(-0.06, y - 0.09, label = task), hjust = 0, color = MUTED, lineheight = 0.95) +
    geom_segment(data = lines, aes(x, y, xend = xend, yend = yend), color = INK, linewidth = 0.4) +
    geom_segment(data = arrows, aes(x, y, xend = xend, yend = yend), color = INK, linewidth = 0.4,
                 arrow = arrow(length = unit(0.07, "inches"), type = "closed")) +
    geom_rect(data = boxes, aes(xmin = x - half_width, xmax = x + half_width,
                                ymin = y - half_height, ymax = y + half_height),
              fill = "white", color = MUTED, linewidth = 0.4) +
    geom_text(data = boxes, aes(x, y + 0.17, label = title), fontface = "bold") +
    geom_text(data = boxes, aes(x, y - 0.09, label = text), lineheight = 0.95) +
    geom_text(data = labels, aes(x, y, label = text, hjust = hjust), color = MUTED) +
    scale_x_continuous(expand = expansion(0)) + scale_y_continuous(expand = expansion(0)) +
    theme_void(base_family = FONT)
  list(plot = plot, width = FULL_WIDTH, height = 4.8, caption = paste(
         "Workflow of the example. REA determines the requirements of a release from an assessment of the attributes",
         "and of the context. The requirements are copied by hand into configuration files, because REA has no",
         "interface to ARX. The researcher chooses the settings that REA does not determine. ARX selects a",
         "transformation and creates the releases. R evaluates the results without using ARX."))
}

# ---- Figure 2: recommended and achieved risk -----------------------------------------------------

risk_figure <- function(results) {
  experiments <- label_runs(results)
  experiments$configuration <- factor(experiments$configuration, rev(CONFIGURATIONS))
  chart <- function(data, title) {
    ggplot(data, aes(y = configuration)) +
      geom_segment(aes(x = achieved, xend = risk_threshold), color = MUTED, linewidth = 0.4) +
      geom_point(aes(x = risk_threshold), shape = "|", size = 6, color = INK) +
      geom_point(aes(x = achieved, fill = configuration, shape = configuration), size = 3.2, color = "white") +
      scale_x_continuous(title, labels = percent, limits = c(0, NA), expand = expansion(c(0, 0.04))) +
      scale_fill_manual(values = COLORS) + scale_shape_manual(values = SHAPES) + labs(y = NULL) +
      theme(legend.position = "none", panel.grid.major.y = element_blank(), axis.text.y = element_text(color = INK))
  }
  values <- function(data) {
    columns <- c("Limit", "Achieved", "Difference")
    text <- c(percent(data$risk_threshold), percent(data$achieved),
              sprintf("%.2f points", 100 * (data$risk_threshold - data$achieved)))
    ggplot(mapping = aes(factor(rep(columns, each = nrow(data)), columns), rep(data$configuration, 3), label = text)) +
      geom_text() + scale_x_discrete(position = "top") +
      theme_void(base_family = FONT) + theme(axis.text.x.top = element_text(size = TEXT_SIZE, color = MUTED))
  }
  average <- experiments[experiments$average, ]
  maximum <- experiments[!experiments$average, ]
  # No average can be higher than the maximum risk, which the class size limits to 1 / k.
  bound <- 1 / min(average$min_class_size)
  average_chart <- chart(average, "Average risk, Trusted Institute") +
    geom_vline(xintercept = bound, linetype = "dotted", color = INK, linewidth = 0.4) +
    annotate("text", x = bound + 0.01, y = 1, hjust = 0, lineheight = 0.95, color = MUTED,
             label = sprintf("Classes of at least %d records limit\nthe average risk to %s",
                             min(average$min_class_size), percent(bound)))
  plot <- average_chart + values(average) + chart(maximum, "Maximum risk, Open Data Release") + values(maximum) +
    plot_layout(ncol = 2, widths = c(3, 2)) + plot_annotation(tag_levels = list(c("A", "", "B", "")))
  list(plot = plot, width = FULL_WIDTH, height = 3, caption = sprintf(paste(
         "Recommended and achieved re-identification risk. (A) Average risk of the releases for the Trusted Institute.",
         "(B) Maximum risk of the open data releases. The vertical bars show the limit recommended by REA. The circles",
         "(El Emam) and squares (SPHN) show the risk of the released records. Differences are given in percentage",
         "points. The dotted line marks the highest average risk that is possible in classes of at least %d records."),
         min(average$min_class_size)))
}

# ---- Figure 3: suppression and information loss --------------------------------------------------

loss_figure <- function(results) {
  experiments <- label_runs(results)
  panel <- function(value, text, title) {
    ggplot(experiments, aes(value, label, fill = configuration)) +
      geom_col(width = 0.55) +
      geom_text(aes(label = text), hjust = 0, nudge_x = 0.02 * max(value)) +
      # The additional space is for the labels next to the bars.
      scale_x_continuous(title, expand = expansion(c(0, 0.4))) +
      scale_fill_manual(values = COLORS) + labs(y = NULL) +
      theme(legend.position = "none", panel.grid.major = element_blank(), axis.text.y = element_text(color = INK),
            plot.margin = margin(4, 12, 4, 4))
  }
  a <- panel(experiments$suppressed_percent,
             sprintf("%s (%.2f%%)", number(experiments$suppressed_records), experiments$suppressed_percent),
             "Suppressed records in %")
  b <- panel(experiments$information_loss, sprintf("%.3f", experiments$information_loss),
             "Information loss from 0 (none) to 1 (complete)") + theme(axis.text.y = element_blank())
  list(plot = a + b + plot_annotation(tag_levels = "A"), width = FULL_WIDTH, height = 2.1, caption = sprintf(paste(
         "Cost of the anonymization. (A) Share and number of the %s original records that ARX suppressed.",
         "(B) Information loss according to the loss metric of ARX, which combines the generalization of the",
         "quasi-identifiers and the suppression of records. The metric has no unit and is not a percentage."),
         number(results$original$records)))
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

levels_figure <- function(results) {
  experiments <- label_runs(results)
  runs <- results$runs[match(experiments$run, results$runs$run), ]
  levels <- hierarchy_levels(results)
  cells <- do.call(rbind, lapply(names(ATTRIBUTES), function(hierarchy) {
    name <- experiments[[paste0(hierarchy, "_level")]]
    known <- levels[levels$hierarchy == hierarchy, ]
    data.frame(label = experiments$label, attribute = ATTRIBUTES[[hierarchy]], name,
               known[match(name, known$name), c("level", "highest")], loss = runs[[paste0(hierarchy, "_loss")]])
  }))
  cells$attribute <- factor(cells$attribute, ATTRIBUTES)
  cells$text <- sprintf("%s\nlevel %d of %d, loss %.3f",
                        describe_level(cells$name), cells$level, cells$highest, cells$loss)
  plot <- ggplot(cells, aes(attribute, label, fill = level / highest)) +
    geom_tile(color = "white", linewidth = 1.2) +
    geom_text(aes(label = text), lineheight = 0.95) +
    scale_x_discrete(position = "top") +
    scale_fill_gradient(low = "#f7f7f7", high = "#8a8a8a", limits = c(0, 1), breaks = c(0, 1),
                        labels = c("Exact", "Removed")) +
    guides(fill = guide_colorbar(barwidth = unit(1.6, "inches"), barheight = unit(0.09, "inches"))) +
    labs(x = NULL, y = NULL) +
    theme(legend.position = "bottom", legend.ticks = element_blank(), panel.grid.major = element_blank(),
          axis.text = element_text(color = INK))
  list(plot = plot, width = FULL_WIDTH, height = 2.9, caption = paste(
         "Selected generalization levels. The shade shows the position of the level between the original value",
         "(level 0) and the removal of the attribute (highest level). The attributes have different numbers of",
         "levels, so the shades of two attributes are not comparable. The loss is the information loss of the",
         "attribute alone. It includes the suppressed records, so that exact values also have a small loss."))
}

# ---- Figure 5: privacy-utility trade-off ---------------------------------------------------------

# Marks the combinations for which no other one has a lower risk without a higher loss.
is_on_frontier <- function(loss, risk) {
  order <- order(loss, risk)
  lowest_risk <- cummin(risk[order])
  frontier <- logical(length(loss))
  frontier[order] <- c(TRUE, diff(lowest_risk) < 0)
  frontier
}

tradeoff_figure <- function(results) {
  experiments <- label_runs(results)
  panel <- function(experiment) {
    all <- results$candidates[results$candidates$run == experiment$run, ]
    points <- all[all$feasible == "yes", ]
    points$risk <- if (experiment$average) points$average_risk else points$maximum_risk
    frontier <- points[is_on_frontier(points$information_loss, points$risk), ]
    frontier <- frontier[order(frontier$information_loss), ]
    selected <- points[points$selected == "yes", ]
    levels <- tolower(describe_level(unlist(selected[c("age_level", "sex_level", "diagnosis_date_level")])))
    limit <- experiment$risk_threshold
    ggplot(points, aes(information_loss, risk)) +
      geom_hline(yintercept = limit, linetype = "dashed", color = INK, linewidth = 0.4) +
      annotate("text", x = 1, y = limit, label = paste("Limit", percent(limit)), hjust = 1, vjust = -0.6) +
      geom_step(data = frontier, color = INK, linewidth = 0.4) +
      geom_point(shape = 21, color = MUTED, fill = "white", size = 1.5, stroke = 0.4) +
      geom_point(data = frontier, color = INK, size = 1.4) +
      geom_text(data = tail(frontier, 1), label = "Pareto frontier", hjust = 1.08) +
      geom_point(data = selected, fill = COLORS[[experiment$configuration]], shape = SHAPES[[experiment$configuration]],
                 size = 3.6, color = "white") +
      geom_text(data = selected, label = "Selected", vjust = -1.9) +
      scale_x_continuous("Information loss", limits = c(0, 1), breaks = seq(0, 1, 0.25)) +
      scale_y_log10(if (experiment$average) "Average risk" else "Maximum risk", labels = percent,
                    limits = c(1e-4, 1), breaks = 10^(-4:0)) +
      labs(title = experiment$label,
           subtitle = sprintf("%d of %d combinations are feasible\nSelected: age %s, sex %s, date %s",
                              nrow(points), nrow(all), levels[1], levels[2], levels[3])) +
      theme(plot.title = element_text(size = TEXT_SIZE + 1, face = "bold"),
            plot.subtitle = element_text(size = TEXT_SIZE, color = MUTED))
  }
  panels <- lapply(seq_len(nrow(experiments)), function(i) panel(experiments[i, ]))
  list(plot = wrap_plots(panels, ncol = 2), width = FULL_WIDTH, height = 5.8, caption = sprintf(paste(
         "Privacy and utility of all feasible combinations of generalization levels. Each requirement was evaluated",
         "with all %d combinations. Each circle is a feasible combination after the necessary suppression. The dashed",
         "line is the limit recommended by REA. The black dots and the line form the Pareto frontier: no other",
         "combination has a lower risk without a higher information loss. ARX selects the feasible combination with",
         "the lowest information loss, not the one with the lowest risk. Combinations that require the suppression of",
         "more than %s of the records, or that remove all quasi-identifiers, have no release and are not shown. The",
         "risk has a logarithmic scale."),
         results$settings$combinations_of_levels, percent(results$settings$suppression_limit)))
}

# ---- Figure 6: sensitivity to the requirements ---------------------------------------------------

sensitivity_figure <- function(results) {
  experiments <- label_runs(results)
  selected <- results$candidates[results$candidates$selected == "yes", ]
  runs <- merge(results$runs, selected, all.x = TRUE)
  runs$suppressed <- runs$required_suppressed_records / results$original$records
  runs$achieved <- ifelse(runs$risk_metric == "AVERAGE", runs$average_risk, runs$maximum_risk)

  # The columns of the figure. Stricter requirements are always on the right.
  risk_axis <- function(title) {
    scale_x_continuous(title, transform = scales::transform_compose("log10", "reverse"), labels = percent,
                       limits = c(1.1, 0.009), breaks = c(1, 0.3, 0.1, 0.05, 0.025, 0.01))
  }
  axes <- list(
    maximum_risk = risk_axis("Limit for the maximum risk"),
    average_risk = risk_axis("Limit for the average risk"),
    class_size = scale_x_log10("Minimum class size", limits = c(1.8, 22), breaks = c(2, 3, 5, 10, 15, 20)))
  # The rows of the figure.
  rows <- list(
    required_min_class_size = scale_y_log10("Required\nclass size", limits = c(1, 110), breaks = c(1, 3, 10, 30, 100)),
    achieved = scale_y_log10("Achieved risk", limits = c(0.005, 1.4), labels = percent, breaks = c(0.01, 0.1, 1)),
    suppressed = scale_y_continuous("Suppressed\nrecords", limits = c(0, 0.05), labels = percent),
    information_loss = scale_y_continuous("Information\nloss", limits = c(0, 0.21)))

  panel <- function(row, column) {
    variable <- if (column == "class_size") "required_min_class_size" else "risk_limit"
    data <- runs[runs$analysis == column, ]
    data$x <- data[[variable]]
    data$y <- data[[row]]
    # The runs with a requirement of REA. In the last column, both configurations have the same point.
    metric <- if (column == "maximum_risk") "MAXIMUM" else "AVERAGE"
    primary <- experiments[experiments$risk_metric == metric, c("risk_threshold", "min_class_size", "configuration")]
    rea <- merge(data, primary, by.x = c("risk_limit", "required_min_class_size"),
                 by.y = c("risk_threshold", "min_class_size"))
    rea <- rea[order(rea$configuration, decreasing = TRUE), ]
    size <- if (column == "class_size") ifelse(rea$configuration == "SPHN", 3.8, 1.9) else 2.6

    plot <- ggplot(data, aes(x, y))
    if (row == "achieved" && column != "class_size") {
      plot <- plot + geom_abline(slope = -1, linetype = "dashed", color = INK, linewidth = 0.4) +
        annotate("text", x = 0.3, y = 0.85, label = "Limit", hjust = 0)
    }
    plot <- plot + geom_point(color = MUTED, size = 1.6) +
      geom_point(data = rea, aes(fill = configuration, shape = configuration), size = size, color = "white",
                 stroke = 0.4) +
      # Requirements without a solution are marked at the lower edge.
      geom_point(data = data[is.na(data$information_loss), ], aes(y = 0), shape = 4, color = INK) +
      scale_fill_manual(values = COLORS) + scale_shape_manual(values = SHAPES) +
      guides(fill = guide_legend(override.aes = list(size = 2.6))) +
      axes[[column]] + rows[[row]] + theme(plot.margin = margin(3, 5, 3, 3))
    if (column != "maximum_risk") plot <- plot + theme(axis.text.y = element_blank(), axis.title.y = element_blank())
    if (row != "information_loss") plot <- plot + theme(axis.text.x = element_blank(), axis.title.x = element_blank())
    plot
  }
  panels <- lapply(names(rows), function(row) lapply(names(axes), function(column) panel(row, column)))
  plot <- wrap_plots(do.call(c, panels), ncol = length(axes)) + plot_layout(guides = "collect") +
    plot_annotation(tag_levels = list(c("A", "B", "C", rep("", length(panels) * length(axes) - 3)))) &
    theme(legend.position = "top")
  class_size_limits <- sort(unique(runs$risk_limit[runs$analysis == "class_size"]), decreasing = TRUE)
  list(plot = plot, width = FULL_WIDTH, height = 6.2, caption = sprintf(paste(
         "Results for other requirements. (A) Limits for the maximum risk, which determine the required class size.",
         "(B) Limits for the average risk with a fixed class size of %d. (C) Class sizes with a limit of %s for the",
         "average risk. Requirements become stricter from left to right. The blue circles and orange squares mark the",
         "requirements of REA, and the gray dots mark the other settings. The achieved risk is the maximum risk in A",
         "and the average risk in B and C. The dashed line shows where the achieved risk would equal the limit. Every",
         "point is a separate run of ARX. The results between the points are not known."),
         min(runs$required_min_class_size[runs$analysis == "average_risk"]),
         paste(percent(class_size_limits), collapse = " or ")))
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
    scale_x_log10("Class size", breaks = c(1, 3, 10, 30, 100, 300)) +
    scale_y_continuous("Records in classes of at most this size", labels = percent) +
    scale_color_manual(values = colors) + scale_linetype_manual(values = lines) +
    guides(color = guide_legend(nrow = 2)) +
    theme(legend.key.width = unit(0.35, "inches"), legend.key.height = unit(0.17, "inches"))
  list(plot = plot, width = 5.2, height = 3.5, caption = paste(
         "Class sizes before and after the anonymization. Each line shows the share of records in classes of at most",
         "the size on the horizontal axis. The unit of observation is the record and not the class. The vertical lines",
         "mark the required class sizes. The horizontal axis is logarithmic."))
}

# ---- Figure 8: logistic regression ---------------------------------------------------------------

TERMS <- c(age = "Age, per 10 years", sex = "Male sex, compared with female sex")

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
    geom_text(data = estimates[is.na(estimates$odds_ratio), ], aes(x = 1), label = "not available", hjust = -0.1,
              position = position) +
    facet_wrap(~term, scales = "free_x") +
    scale_shape_manual(values = c("Original values" = 21, "Released values" = 19)) +
    guides(shape = guide_legend(reverse = TRUE)) +
    scale_x_log10("Odds ratio with 95% confidence interval") + labs(y = NULL) +
    theme(axis.text.y = element_text(color = INK), panel.grid.major.y = element_blank())
  list(plot = plot, width = FULL_WIDTH, height = 2.9, caption = paste(
         "Association of age and sex with a documented critical phase. Odds ratios of logistic regressions with both",
         "variables. Open circles use the original values, for the releases only of the retained records. Filled",
         "circles use the released values, with the midpoint of each age group. The change from the original dataset",
         "to an open circle is the effect of suppression. The change from an open to a filled circle is the effect of",
         "generalization. The axes are logarithmic and differ between the two panels."))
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

# Writes each figure as PDF and SVG, which can be enlarged without loss, and as PNG with 600 dpi.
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
    ggsave(file("svg"), figure$plot, svglite::svglite, width = figure$width, height = figure$height, bg = "white")
    ggsave(file("png"), figure$plot, ragg::agg_png, width = figure$width, height = figure$height, dpi = 600,
           bg = "white")
  }
}
