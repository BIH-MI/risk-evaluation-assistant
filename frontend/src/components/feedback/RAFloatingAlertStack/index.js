import PropTypes from "prop-types";
import { useTheme } from "@mui/material/styles";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import RAAlert from "components/feedback/RAAlert";

/**
 * Shows messages one above the other in the bottom right corner of the window. Every page
 * has only one stack, because several would overlap.
 *
 * Entries without a message are skipped, so a page can always pass all messages that it
 * may have to show.
 */
function RAFloatingAlertStack({ alerts }) {
  const theme = useTheme();
  const visibleAlerts = alerts.filter((alert) => Boolean(alert?.message));

  if (!visibleAlerts.length) return null;

  return (
    <RABox
      sx={{
        position: "fixed",
        bottom: theme.spacing(2),
        right: theme.spacing(2),
        zIndex: theme.zIndex.snackbar,
        width: 300,
        display: "flex",
        flexDirection: "column",
        gap: 1,
      }}
    >
      {visibleAlerts.map(
        ({ id, color, message, onClose, dismissible, persistent }) => (
          <RAAlert
            key={id}
            color={color || "error"}
            dismissible={dismissible !== false}
            persistent={persistent}
            onClose={onClose}
          >
            <RATypography
              variant="body2"
              color="white"
              sx={{ whiteSpace: "pre-line" }}
            >
              {message}
            </RATypography>
          </RAAlert>
        )
      )}
    </RABox>
  );
}

RAFloatingAlertStack.propTypes = {
  alerts: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
        .isRequired,
      color: PropTypes.oneOf([
        "primary",
        "secondary",
        "info",
        "success",
        "warning",
        "error",
        "light",
        "dark",
      ]),
      message: PropTypes.node,
      onClose: PropTypes.func,
      dismissible: PropTypes.bool,
      persistent: PropTypes.bool,
    })
  ),
};

RAFloatingAlertStack.defaultProps = {
  alerts: [],
};

export default RAFloatingAlertStack;
