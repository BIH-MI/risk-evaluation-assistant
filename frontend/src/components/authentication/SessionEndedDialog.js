import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "react-oidc-context";

import RATypography from "components/display/RATypography";
import RADialog from "components/feedback/RADialog";
import RAButton from "components/input/RAButton";
import RABox from "components/layout/RABox";

/**
 * Covers the page until the user has signed in again. This happens in a separate
 * window, so that the entries on the page are kept.
 */
export default function SessionEndedDialog() {
  const { signinPopup } = useAuth();
  const { t } = useTranslation();
  const [hasFailed, setHasFailed] = useState(false);

  // The button stays enabled in the meantime, because we are not informed if the
  // user closes the sign-in window.
  const signIn = async () => {
    setHasFailed(false);
    const user = await signinPopup();
    if (!user) setHasFailed(true);
  };

  return (
    <RADialog
      open
      hidesPage
      title={t("common.sessionEnded.title")}
      cancelText={null}
      confirmText={t("common.sessionEnded.signIn")}
      onClose={() => {}}
      onConfirm={signIn}
    >
      {t("common.sessionEnded.message")}
      {hasFailed && (
        <RABox mt={2}>
          <RATypography variant="body2" color="error">
            {t("common.sessionEnded.failed")}
          </RATypography>
          <RAButton
            variant="text"
            color="secondary"
            onClick={() => window.location.reload()}
          >
            {t("common.sessionEnded.reload")}
          </RAButton>
        </RABox>
      )}
    </RADialog>
  );
}
