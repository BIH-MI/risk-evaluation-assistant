import React from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import {
  Box,
  IconButton,
  MenuItem,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from "@mui/material";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import CloseIcon from "@mui/icons-material/Close";

import RATypography from "components/display/RATypography";
import RAButton from "components/input/RAButton";
import RAInput from "components/input/RAInput";
import OnBlurRAInput from "components/input/RAInput/OnBlurRAInput";

import LocalizedTextField from "./LocalizedTextField";

const FIELD_HEIGHT = "40px";
const FIELD_SX = { "& .MuiInputBase-root": { height: FIELD_HEIGHT } };

// The toggle and the button are centered, and in line with the fields beside them.
const CONTROL_SX = {
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  height: FIELD_HEIGHT,
};

// Fields of one option stay in line when translations are shown below its text.
const CELL_SX = {
  px: 1,
  py: 1,
  verticalAlign: "top",
  "&:first-of-type": { pl: 0 },
};

/** Answer options of an open question. */
export default function OptionsEditor({
  options,
  languages,
  isMissingTextMarked,
  isReadOnly,
  onChange,
}) {
  const { t } = useTranslation();

  const columns = [
    { label: t("configurations.questions.optionText"), minWidth: 220 },
    {
      label: t("configurations.questions.impact"),
      width: 150,
      textAlign: "center",
    },
    {
      label: t("configurations.questions.score", "Score"),
      width: 110,
      textAlign: "center",
    },
    {
      label: t("configurations.questions.highRiskTrigger"),
      width: 140,
      textAlign: "center",
    },
    ...(isReadOnly
      ? []
      : [
          {
            label: t("configurations.dialogs.delete"),
            width: 80,
            textAlign: "center",
          },
        ]),
  ];

  const addOption = () =>
    onChange([
      ...options,
      {
        _tempId: Date.now(),
        code: "",
        text: "",
        textTranslations: {},
        score: 0.0,
        impact: "NEUTRAL",
        isHighRiskTrigger: false,
      },
    ]);

  const replaceOption = (index, changedOption) =>
    onChange(
      options.map((option, i) => (i === index ? changedOption : option))
    );

  const removeOption = (index) =>
    onChange(options.filter((_, i) => i !== index));

  return (
    <>
      {options.length > 0 && (
        <TableContainer
          sx={{ boxShadow: "none", backgroundColor: "transparent" }}
        >
          <Table size="small">
            <TableHead sx={{ display: "table-header-group" }}>
              <TableRow>
                {columns.map(({ label, ...columnSx }) => (
                  <TableCell key={label} sx={{ ...CELL_SX, ...columnSx }}>
                    <RATypography variant="caption" fontWeight="bold">
                      {label}
                    </RATypography>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {options.map((option, index) => (
                <TableRow
                  key={option.id || option.code || option._tempId || index}
                >
                  <TableCell sx={CELL_SX}>
                    <LocalizedTextField
                      item={option}
                      field="text"
                      label={t("configurations.questions.optionText")}
                      isLabelVisible={false}
                      languages={languages}
                      isMissingTextMarked={isMissingTextMarked}
                      disabled={isReadOnly}
                      onChange={(changedOption) =>
                        replaceOption(index, changedOption)
                      }
                      sx={FIELD_SX}
                    />
                  </TableCell>
                  <TableCell sx={CELL_SX}>
                    <RAInput
                      select
                      size="small"
                      fullWidth
                      value={option.impact || "NEUTRAL"}
                      onChange={(event) =>
                        replaceOption(index, {
                          ...option,
                          impact: event.target.value,
                        })
                      }
                      disabled={isReadOnly}
                      SelectProps={{
                        SelectDisplayProps: {
                          "aria-label": t("configurations.questions.impact"),
                        },
                      }}
                      sx={FIELD_SX}
                    >
                      <MenuItem value="POSITIVE">Positive (+)</MenuItem>
                      <MenuItem value="NEUTRAL">Neutral</MenuItem>
                      <MenuItem value="NEGATIVE">Negative (-)</MenuItem>
                    </RAInput>
                  </TableCell>
                  <TableCell sx={CELL_SX}>
                    <OnBlurRAInput
                      type="number"
                      size="small"
                      fullWidth
                      value={option.score ?? 0.0}
                      onCommit={(score) =>
                        replaceOption(index, {
                          ...option,
                          score: Number(score),
                        })
                      }
                      disabled={isReadOnly}
                      inputProps={{
                        "aria-label": t(
                          "configurations.questions.score",
                          "Score"
                        ),
                      }}
                      sx={FIELD_SX}
                    />
                  </TableCell>
                  <TableCell sx={CELL_SX}>
                    <Tooltip
                      title={t("configurations.questions.instantFail")}
                      placement="top"
                      arrow
                    >
                      <Box sx={CONTROL_SX}>
                        <Switch
                          size="small"
                          checked={option.isHighRiskTrigger || false}
                          onChange={(event) =>
                            replaceOption(index, {
                              ...option,
                              isHighRiskTrigger: event.target.checked,
                            })
                          }
                          disabled={isReadOnly}
                          inputProps={{
                            "aria-label": t(
                              "configurations.questions.highRiskTrigger"
                            ),
                          }}
                        />
                      </Box>
                    </Tooltip>
                  </TableCell>
                  {!isReadOnly && (
                    <TableCell sx={CELL_SX}>
                      <Box sx={CONTROL_SX}>
                        <IconButton
                          color="error"
                          aria-label={t("configurations.dialogs.delete")}
                          onClick={() => removeOption(index)}
                        >
                          <CloseIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {!isReadOnly && (
        <RAButton
          variant="text"
          color="primary"
          startIcon={<AddCircleIcon />}
          onClick={addOption}
        >
          {t("configurations.questions.addOption", "Add Option")}
        </RAButton>
      )}
    </>
  );
}

OptionsEditor.propTypes = {
  options: PropTypes.arrayOf(PropTypes.object).isRequired,
  languages: PropTypes.object.isRequired,
  isMissingTextMarked: PropTypes.bool,
  isReadOnly: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
};

OptionsEditor.defaultProps = { isMissingTextMarked: false, isReadOnly: false };
