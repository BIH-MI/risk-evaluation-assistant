import React from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RAButton from "components/input/RAButton";
import RABox from "components/layout/RABox";
import { getCategoryName } from "utils/questionnaire";

const getTabSx = (isActive) => (theme) => {
  const inactiveBackground =
    theme.palette.background.card || theme.palette.background.default;

  return {
    // The tabs share the width of small screens and wrap if their labels are too long.
    flex: { xs: "1 1 auto", sm: "none" },
    minWidth: { sm: 200 },
    minHeight: 44,
    py: 1,
    px: 2,
    fontWeight: isActive ? "bold" : "normal",
    textTransform: "none",
    bgcolor: isActive ? theme.palette.primary.main : inactiveBackground,
    color: isActive
      ? theme.palette.primary.contrastText
      : theme.palette.text.primary,
    borderColor: isActive
      ? theme.palette.primary.main
      : theme.palette.light?.main || theme.palette.divider,
    "&:hover": {
      bgcolor: isActive
        ? theme.palette.primary.dark
        : theme.palette.action.hover,
    },
    transition: theme.transitions.create(
      ["background-color", "border-color", "color"],
      { duration: theme.transitions.duration.short }
    ),
  };
};

/** Switches between the risk categories of a questionnaire. */
export default function CategoryTabs({ categories, activeCode, onChange }) {
  const { t } = useTranslation();

  return (
    <RABox display="flex" flexWrap="wrap" justifyContent="center" gap={1.5}>
      {categories.map((category) => {
        const isActive = category.code === activeCode;

        return (
          <RAButton
            key={category.code}
            variant={isActive ? "contained" : "outlined"}
            color={isActive ? "primary" : "secondary"}
            aria-pressed={isActive}
            onClick={() => onChange(category.code)}
            sx={getTabSx(isActive)}
          >
            {getCategoryName(category, t)}
          </RAButton>
        );
      })}
    </RABox>
  );
}

CategoryTabs.propTypes = {
  categories: PropTypes.arrayOf(
    PropTypes.shape({
      code: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
    })
  ).isRequired,
  activeCode: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
};
