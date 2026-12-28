import PropTypes from "prop-types";
import { CircularProgress } from "@mui/material";

import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import RABox from "components/layout/RABox";
import { getErrorMessage } from "utils/errors";

/** Shown instead of a form until its data is loaded. */
export default function FormLoading({ error }) {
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

  // Fills the space between the navigation bar and the footer, see DashboardLayout.
  return (
    <RABox
      flexGrow={1}
      display="flex"
      justifyContent="center"
      alignItems="center"
    >
      <CircularProgress size={60} thickness={4} color="primary" disableShrink />
    </RABox>
  );
}

FormLoading.propTypes = {
  error: PropTypes.shape({ message: PropTypes.string }),
};

FormLoading.defaultProps = {
  error: null,
};
