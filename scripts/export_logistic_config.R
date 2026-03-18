suppressPackageStartupMessages({
  library(jsonlite)
  library(readr)
})

args <- commandArgs(trailingOnly = TRUE)

if (length(args) < 3) {
  cat(
    paste(
      "Usage:",
      "Rscript scripts/export_logistic_config.R <csv_path> <outcome_column> <predictor1> [predictor2 ...]",
      "\nExample:",
      "Rscript scripts/export_logistic_config.R data/ards.csv outcome age sex pao2_fio2 crp sepsis",
      sep = "\n"
    )
  )
  quit(status = 1)
}

csv_path <- args[[1]]
outcome_column <- args[[2]]
predictor_columns <- args[-c(1, 2)]

data <- read_csv(csv_path, show_col_types = FALSE)

required_columns <- c(outcome_column, predictor_columns)
missing_columns <- setdiff(required_columns, names(data))
if (length(missing_columns) > 0) {
  stop("Missing columns: ", paste(missing_columns, collapse = ", "))
}

model_data <- data[, required_columns, drop = FALSE]
model_data <- model_data[stats::complete.cases(model_data), , drop = FALSE]

if (nrow(model_data) < 20) {
  stop("Too few complete rows to fit a stable logistic model.")
}

outcome_values <- unique(model_data[[outcome_column]])
if (length(outcome_values) != 2) {
  stop("Outcome column must have exactly 2 unique values for logistic regression.")
}

model_data[[outcome_column]] <- as.integer(as.factor(model_data[[outcome_column]])) - 1L

for (column_name in predictor_columns) {
  column <- model_data[[column_name]]
  if (is.character(column) || is.logical(column)) {
    model_data[[column_name]] <- factor(column)
  }
}

formula_text <- paste(outcome_column, "~", paste(predictor_columns, collapse = " + "))
fit <- glm(stats::as.formula(formula_text), data = model_data, family = stats::binomial())

coefficients <- stats::coef(fit)
intercept <- unname(coefficients[["(Intercept)"]])

build_numeric_field <- function(column_name, column, coefficient) {
  cleaned <- stats::na.omit(column)
  is_whole_number <- all(abs(cleaned - round(cleaned)) < .Machine$double.eps^0.5)
  list(
    id = column_name,
    label = column_name,
    type = "number",
    unit = "",
    min = unname(floor(min(cleaned))),
    max = unname(ceiling(max(cleaned))),
    step = if (is_whole_number) 1 else 0.1,
    default = unname(round(stats::median(cleaned), 2)),
    coefficient = unname(coefficient)
  )
}

build_factor_field <- function(column_name, column, all_coefficients) {
  levels_vec <- levels(column)
  baseline <- levels_vec[[1]]
  options <- list(
    list(value = baseline, label = baseline, encoded = 0, contribution = 0)
  )

  if (length(levels_vec) > 1) {
    for (level_name in levels_vec[-1]) {
      term_name <- paste0(column_name, level_name)
      matched <- names(all_coefficients)[names(all_coefficients) == term_name]

      if (length(matched) == 0) {
        matched <- names(all_coefficients)[grepl(paste0("^", column_name), names(all_coefficients))]
        matched <- matched[grepl(level_name, matched, fixed = TRUE)]
      }

      contribution <- if (length(matched) > 0) unname(all_coefficients[[matched[[1]]]]) else 0
      options[[length(options) + 1]] <- list(
        value = level_name,
        label = level_name,
        encoded = length(options),
        contribution = contribution
      )
    }
  }

  list(
    id = column_name,
    label = column_name,
    type = "select",
    default = baseline,
    options = options
  )
}

fields <- list()
for (column_name in predictor_columns) {
  column <- model_data[[column_name]]
  if (is.factor(column)) {
    fields[[length(fields) + 1]] <- build_factor_field(column_name, column, coefficients)
  } else {
    fields[[length(fields) + 1]] <- build_numeric_field(column_name, column, coefficients[[column_name]])
  }
}

sections <- list(
  list(
    title = "Model Inputs",
    fields = fields
  )
)

summary_text <- paste(
  c(
    sprintf("Sample size: %d", nrow(model_data)),
    sprintf("Event count: %d", sum(model_data[[outcome_column]] == 1)),
    sprintf("Event rate: %.1f%%", mean(model_data[[outcome_column]] == 1) * 100),
    sprintf("Formula: %s", formula_text)
  ),
  collapse = "\n"
)

config <- list(
  meta = list(
    title = paste0(outcome_column, " Prediction Calculator"),
    subtitle = "Auto-exported by scripts/export_logistic_config.R. Please review labels, units, and descriptions before release.",
    badge = "Auto-generated",
    modelName = paste0(outcome_column, " Logistic Regression"),
    description = "This file was generated from a CSV-based logistic regression fit. Review labels, reference levels, and clinical wording before deployment.",
    targetPopulation = "To be completed",
    outcomeLabel = outcome_column,
    notes = strsplit(summary_text, "\n", fixed = TRUE)[[1]]
  ),
  predictor = list(
    type = "logistic",
    intercept = intercept,
    equationLabel = "Logistic Regression",
    equationPreview = "P = 1 / (1 + exp(-(Intercept + sum(beta_i * X_i))))",
    riskBands = list(
      list(max = 0.15, label = "Low risk", description = "Replace these cutoffs with the thresholds from your study."),
      list(max = 0.35, label = "Moderate risk", description = "Replace these cutoffs with the thresholds from your study."),
      list(max = 1, label = "High risk", description = "Replace these cutoffs with the thresholds from your study.")
    )
  ),
  sections = sections
)

json <- toJSON(config, auto_unbox = TRUE, pretty = TRUE, null = "null")
output_lines <- c("window.modelConfig = ", json, ";")
writeLines(output_lines, "model-config.generated.js", useBytes = TRUE)

cat("Generated: model-config.generated.js\n")
cat("Please review labels, units, factor reference levels, and risk thresholds before use.\n")
