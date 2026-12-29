import PropTypes from "prop-types";
import { CircularProgress } from "@mui/material";

import RATypography from "components/display/RATypography";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import RABox from "components/layout/RABox";
import { getErrorMessage } from "utils/errors";

/**
 * Shown instead of a form until its data is loaded, or instead of the part of a form
 * that is still being processed. The message appears below the circle.
 */
export default function FormLoading({ error, message }) {
  if (error) {
    return (
      <RAFloatingAlertStack
        alerts={[
          {
            id: "loadError",
            color: "error",
            message: getErrorMessage(error),
            persistent: true,
            // Without the message, the page would be empty.
            dismissible: false,
          },
        ]}
      />
    );
  }

  // Fills the free height of its parent, which must be a flex column. For a page, this is
  // the space between the navigation bar and the footer, see DashboardLayout.
  return (
    <RABox
      flexGrow={1}
      display="flex"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      gap={1}
    >
      <CircularProgress
        size={60}
        thickness={4}
        color="primary"
        disableShrink
        aria-label={message}
      />
      {message && (
        <RATypography
          variant="caption"
          color="text"
          textAlign="center"
          role="status"
          // A long file name wraps. It would otherwise make the page scroll sideways.
          sx={{ overflowWrap: "anywhere" }}
        >
          {message}
        </RATypography>
      )}
    </RABox>
  );
}

FormLoading.propTypes = {
  error: PropTypes.shape({ message: PropTypes.string }),
  message: PropTypes.string,
};

FormLoading.defaultProps = {
  error: null,
  message: null,
};
