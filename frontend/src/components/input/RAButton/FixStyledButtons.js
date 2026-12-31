import RAButton from "components/input/RAButton";
import PropTypes from "prop-types";
import { forwardRef } from "react";

import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import AssessmentIcon from "@mui/icons-material/Assessment";
import AssignmentIcon from "@mui/icons-material/Assignment";
import ArchiveIcon from "@mui/icons-material/Archive";
import AltRouteIcon from "@mui/icons-material/AltRoute";
import RemoveRedEyeIcon from "@mui/icons-material/RemoveRedEye";
import StarIcon from "@mui/icons-material/Star";
import { useMaterialUIController } from "context";

// The buttons are dark in light mode and light in dark mode.
const useInverseThemeColors = () => {
  const [controller] = useMaterialUIController();

  const bgColor = controller.darkMode ? "white" : "dark";
  const textColor = controller.darkMode ? "dark" : "white";

  return { bgColor, textColor };
};

export const EditIconButton = forwardRef(({ onClick, ...rest }, ref) => {
  const { bgColor, textColor } = useInverseThemeColors();

  return (
    <RAButton
      component="span"
      ref={ref}
      onClick={onClick}
      iconOnly
      aria-label="edit"
      variant="contained"
      color={bgColor}
      size="small"
      {...rest}
    >
      <EditIcon fontSize="small" sx={{ color: textColor }} />
    </RAButton>
  );
});

EditIconButton.propTypes = {
  onClick: PropTypes.func,
};
EditIconButton.defaultProps = {
  onClick: undefined,
};

export const CancelIconButton = forwardRef(({ onClick, ...rest }, ref) => {
  const { bgColor, textColor } = useInverseThemeColors();

  return (
    <RAButton
      component="span"
      ref={ref}
      onClick={onClick}
      iconOnly
      aria-label="cancel"
      variant="contained"
      color={bgColor}
      size="small"
      {...rest}
    >
      <CloseIcon fontSize="small" sx={{ color: textColor }} />
    </RAButton>
  );
});

CancelIconButton.propTypes = {
  onClick: PropTypes.func,
};
CancelIconButton.defaultProps = {
  onClick: undefined,
};

export const AssessmentIconButton = forwardRef(({ onClick, ...rest }, ref) => {
  const { bgColor, textColor } = useInverseThemeColors();

  return (
    <RAButton
      component="span"
      ref={ref}
      onClick={onClick}
      iconOnly
      aria-label="assessment"
      variant="contained"
      color={bgColor}
      size="small"
      {...rest}
    >
      <AssessmentIcon fontSize="small" sx={{ color: textColor }} />
    </RAButton>
  );
});

AssessmentIconButton.propTypes = {
  onClick: PropTypes.func,
};
AssessmentIconButton.defaultProps = {
  onClick: undefined,
};

export const ForkIconButton = forwardRef(({ onClick, ...rest }, ref) => {
  const { bgColor, textColor } = useInverseThemeColors();

  return (
    <RAButton
      component="span"
      ref={ref}
      onClick={onClick}
      iconOnly
      aria-label="fork"
      variant="contained"
      color={bgColor}
      size="small"
      {...rest}
    >
      <AltRouteIcon fontSize="small" sx={{ color: textColor }} />
    </RAButton>
  );
});

ForkIconButton.propTypes = {
  onClick: PropTypes.func,
};
ForkIconButton.defaultProps = {
  onClick: undefined,
};

export const DefaultIconButton = forwardRef(({ onClick, ...rest }, ref) => {
  const { bgColor, textColor } = useInverseThemeColors();

  return (
    <RAButton
      component="span"
      ref={ref}
      onClick={onClick}
      iconOnly
      aria-label="set default"
      variant="contained"
      color={bgColor}
      size="small"
      {...rest}
    >
      <StarIcon fontSize="small" sx={{ color: textColor }} />
    </RAButton>
  );
});

DefaultIconButton.propTypes = {
  onClick: PropTypes.func,
};
DefaultIconButton.defaultProps = {
  onClick: undefined,
};

export const ArchiveIconButton = forwardRef(({ onClick, ...rest }, ref) => {
  const { bgColor, textColor } = useInverseThemeColors();

  return (
    <RAButton
      component="span"
      ref={ref}
      onClick={onClick}
      iconOnly
      aria-label="archive"
      variant="contained"
      color={bgColor}
      size="small"
      {...rest}
    >
      <ArchiveIcon fontSize="small" sx={{ color: textColor }} />
    </RAButton>
  );
});

ArchiveIconButton.propTypes = {
  onClick: PropTypes.func,
};
ArchiveIconButton.defaultProps = {
  onClick: undefined,
};

export const FloatingAddButton = forwardRef(({ onClick, ...rest }, ref) => {
  const [controller] = useMaterialUIController();
  const { sidenavColor } = controller;

  return (
    <RAButton
      ref={ref}
      onClick={onClick}
      iconOnly
      aria-label="add"
      variant="gradient"
      color={sidenavColor}
      circular
      size="medium"
      {...rest}
    >
      <AddIcon fontSize="small" />
    </RAButton>
  );
});

FloatingAddButton.propTypes = {
  onClick: PropTypes.func,
};
FloatingAddButton.defaultProps = {
  onClick: undefined,
};

export const ReportIconButton = forwardRef(({ onClick, ...rest }, ref) => {
  const { bgColor, textColor } = useInverseThemeColors();

  return (
    <RAButton
      component="span"
      ref={ref}
      onClick={onClick}
      iconOnly
      aria-label="report"
      variant="contained"
      color={bgColor}
      size="small"
      {...rest}
    >
      <AssignmentIcon fontSize="small" sx={{ color: textColor }} />
    </RAButton>
  );
});

ReportIconButton.propTypes = {
  onClick: PropTypes.func,
};
ReportIconButton.defaultProps = {
  onClick: undefined,
};

export const ViewIconButton = forwardRef(({ onClick, ...rest }, ref) => {
  const { bgColor, textColor } = useInverseThemeColors();

  return (
    <RAButton
      component="span"
      ref={ref}
      onClick={onClick}
      iconOnly
      aria-label="view"
      variant="contained"
      color={bgColor}
      size="small"
      {...rest}
    >
      <RemoveRedEyeIcon fontSize="small" sx={{ color: textColor }} />
    </RAButton>
  );
});

ViewIconButton.propTypes = {
  onClick: PropTypes.func,
};
ViewIconButton.defaultProps = {
  onClick: undefined,
};
