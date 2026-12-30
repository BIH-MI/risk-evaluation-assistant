import { useTranslation } from "react-i18next";
import { useAuth } from "react-oidc-context";
import { useNavigate } from "react-router-dom";

import RADialog from "components/feedback/RADialog";

/**
 * Shown instead of the pages if the backend does not accept the signed-in account,
 * because its user name already belongs to another account or to earlier records.
 */
export default function AccountRefusedDialog() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <RADialog
      open
      hidesPage
      title={t("common.accountRefused.title")}
      cancelText={null}
      confirmText={t("account.logout")}
      onClose={() => {}}
      onConfirm={() => navigate("/logout")}
    >
      {t("common.accountRefused.message", {
        username: user?.profile?.preferred_username,
      })}
    </RADialog>
  );
}
