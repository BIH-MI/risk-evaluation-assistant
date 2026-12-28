import React, { useId } from "react";
import PropTypes from "prop-types";
import { FormControlLabel, IconButton, Radio, RadioGroup, Tooltip } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useTranslation } from "react-i18next";
import { alpha, useTheme } from "@mui/material/styles";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import { HighlightedField } from "components/feedback/FieldHighlight";
import { answerKey } from "utils/questionnaire";

function getQuestionSx(isOutdated) {
  return ({ palette }) => ({
    p: 3,
    border: 1,
    borderColor: "divider",
    borderRadius: 2,
    backgroundColor: isOutdated
      ? alpha(palette.error.main, 0.12)
      : "transparent",
  });
}

// A long label wraps beside its radio button instead of below it.
const optionSx = {
  display: "flex",
  alignItems: "flex-start",
  // Ends the clickable area with the text.
  alignSelf: "flex-start",
  // Places the radio button exactly below the first letter of the question.
  m: 0,
  ml: -0.5,
  "& .MuiRadio-root": { p: 0.5 },
  // Centers the first line of the text on the radio button.
  "& .MuiFormControlLabel-label": { pt: "2.5px" },
};

/** Shows every question in a container of its own, with one option per line. */
export default function Questionnaire({
  questions,
  values,
  onChange,
  showRowNumbers,
  isReadOnly,
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const questionnaireId = useId();

  return (
    <RABox
      sx={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 2,
      }}
    >
      {questions.map((question, index) => (
        <RABox key={question.id} sx={getQuestionSx(question.isOutdated)}>
          <RATypography
            id={`${questionnaireId}-${question.id}-label`}
            variant="subtitle2"
            fontWeight="medium"
            mb={1}
            color={question.isOutdated ? "error" : "dark"}
          >
            {showRowNumbers && `${index + 1}. `}
            {question.text}
            {question.isRequired && (
              <span aria-hidden="true" style={{ color: theme.palette.error.main }}>
                {" *"}
              </span>
            )}
            {question.explanation && (
              <Tooltip
                title={question.explanation}
                arrow
                describeChild
                componentsProps={{
                  tooltip: {
                    sx: {
                      maxWidth: "min(480px, calc(100vw - 32px))",
                      textAlign: "left",
                      fontSize: "0.875rem",
                      lineHeight: 1.6,
                      px: 2,
                      py: 1.5,
                      overflowWrap: "anywhere",
                    },
                  },
                }}
              >
                <IconButton
                  type="button"
                  size="small"
                  aria-label={t("common.moreInformation", "More information")}
                  sx={{ ml: 0.5, p: 0.5, verticalAlign: "middle", color: "info.main" }}
                >
                  <InfoOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </RATypography>

          <HighlightedField fieldKey={answerKey(question.id)}>
            <RadioGroup
              sx={{ gap: 0.5 }}
              aria-labelledby={`${questionnaireId}-${question.id}-label`}
              aria-required={question.isRequired || undefined}
              value={values[question.id] ?? ""}
              onChange={(event) => onChange(question.id, event.target.value)}
            >
              {(question.options || []).map((option, optionIndex) => {
                const optionValue = String(
                  option.code ?? option.id ?? option.text ?? optionIndex
                );

                return (
                  <FormControlLabel
                    key={optionValue}
                    value={optionValue}
                    control={
                      <Radio
                        disableRipple
                        disabled={question.disabled || isReadOnly}
                        sx={{
                          color: theme.palette.info.main,
                          "&.Mui-checked": {
                            color: theme.palette.info.main,
                          },
                        }}
                      />
                    }
                    label={
                      <RATypography
                        variant="button"
                        color="text"
                        fontWeight="regular"
                      >
                        {option.text}
                      </RATypography>
                    }
                    sx={optionSx}
                  />
                );
              })}
            </RadioGroup>
          </HighlightedField>

          {question.isRequired && !values[question.id] && (
            <RATypography variant="caption" color="error">
              {t("common.requiredAnswerMissing", "Required answer missing")}
            </RATypography>
          )}
        </RABox>
      ))}
    </RABox>
  );
}

Questionnaire.propTypes = {
  questions: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      text: PropTypes.string.isRequired,
      explanation: PropTypes.string,
      disabled: PropTypes.bool,
      isOutdated: PropTypes.bool,
      isRequired: PropTypes.bool,
      options: PropTypes.arrayOf(
        PropTypes.shape({
          code: PropTypes.string,
          id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
          text: PropTypes.string.isRequired,
        })
      ),
    })
  ).isRequired,
  values: PropTypes.objectOf(
    PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  ),
  onChange: PropTypes.func.isRequired,
  showRowNumbers: PropTypes.bool,
  isReadOnly: PropTypes.bool,
};

Questionnaire.defaultProps = {
  values: {},
  showRowNumbers: false,
  isReadOnly: false,
};
