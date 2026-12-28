import PropTypes from "prop-types";

import Icon from "@mui/material/Icon";

import RABox from "components/layout/RABox";

import { useMaterialUIController } from "context";

const ARIA_SORT = { none: "none", asc: "ascending", desc: "descending" };

function DataTableHeadCell({
  width,
  children,
  sorted,
  align,
  onClick,
  ...rest
}) {
  const [controller] = useMaterialUIController();
  const { darkMode } = controller;

  // Makes a sortable header usable with the keyboard.
  const sortButtonProps = onClick && {
    onClick,
    role: "button",
    tabIndex: 0,
    onKeyDown: (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault(); // The space bar would scroll the page.
      onClick(event);
    },
  };

  return (
    <RABox
      component="th"
      width={width}
      px={3}
      aria-sort={onClick && ARIA_SORT[sorted]}
      sx={({ palette: { light }, borders: { borderWidth } }) => ({
        borderBottom: `${borderWidth[1]} solid ${light.main}`,
      })}
    >
      <RABox
        {...rest}
        {...sortButtonProps}
        position="relative"
        textAlign={align}
        color={darkMode ? "white" : "secondary"}
        opacity={0.7}
        sx={({ palette: { info }, typography: { size, fontWeightBold } }) => ({
          fontSize: size.xxs,
          fontWeight: fontWeightBold,
          textTransform: "uppercase",
          cursor: sorted && "pointer",
          userSelect: sorted && "none",
          "&:focus-visible": {
            outline: `2px solid ${info.main}`,
            outlineOffset: 4,
          },
        })}
      >
        {children}
        {sorted && (
          <RABox
            position="absolute"
            top={0}
            right={align !== "right" ? "16px" : 0}
            left={align === "right" ? "-5px" : "unset"}
            sx={({ typography: { size } }) => ({
              fontSize: size.lg,
            })}
          >
            <RABox
              position="absolute"
              top={-6}
              color="text"
              opacity={sorted === "asc" ? 1 : 0.5}
            >
              <Icon>arrow_drop_up</Icon>
            </RABox>
            <RABox
              position="absolute"
              top={0}
              color="text"
              opacity={sorted === "desc" ? 1 : 0.5}
            >
              <Icon>arrow_drop_down</Icon>
            </RABox>
          </RABox>
        )}
      </RABox>
    </RABox>
  );
}

DataTableHeadCell.defaultProps = {
  width: "auto",
  sorted: "none",
  align: "left",
  onClick: undefined,
};

DataTableHeadCell.propTypes = {
  width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  children: PropTypes.node.isRequired,
  sorted: PropTypes.oneOf([false, "none", "asc", "desc"]),
  align: PropTypes.oneOf(["left", "right", "center"]),
  /** Changes the sorting; undefined for columns that cannot be sorted. */
  onClick: PropTypes.func,
};

export default DataTableHeadCell;
