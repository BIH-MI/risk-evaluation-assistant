import { useState } from "react";
import PropTypes from "prop-types";
import { useAuth } from "react-oidc-context";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Divider from "@mui/material/Divider";
import Icon from "@mui/material/Icon";
import IconButton from "@mui/material/IconButton";
import Popover from "@mui/material/Popover";

import accountIcon from "assets/images/icons/users/account.png";
import RATypography from "components/display/RATypography";
import RABox from "components/layout/RABox";
import { getAccountDetails, isAdminUser } from "utils/auth";
import AccountAction from "./AccountAction";
import LanguageMenu from "./LanguageMenu";
import { navbarAccountButton } from "./styles";

/** The icon replaces the label, so screen readers need its name. */
function AccountDetail({ icon, label, value }) {
  return (
    <RABox display="flex" alignItems="center" gap={0.75} color="text">
      <Icon role="img" aria-hidden={false} aria-label={label} fontSize="small">
        {icon}
      </Icon>
      <RATypography variant="button" color="text">
        {value}
      </RATypography>
    </RABox>
  );
}

AccountDetail.propTypes = {
  icon: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
};

/**
 * Shows who is signed in. On small screens, only the icon is visible and the
 * popover contains the details. It also lists the language and logout actions.
 */
export default function AccountMenu() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [anchorElement, setAnchorElement] = useState(null);
  const isOpen = Boolean(anchorElement);

  const { name, department } = getAccountDetails(user);
  const role = t(
    isAdminUser(user) ? "account.roles.admin" : "account.roles.user"
  );

  const handleClose = () => setAnchorElement(null);

  const handleLogout = () => {
    handleClose();
    navigate("/logout");
  };

  return (
    <>
      <IconButton
        size="small"
        disableRipple
        color="inherit"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        sx={navbarAccountButton}
        onClick={(event) => setAnchorElement(event.currentTarget)}
      >
        <img
          src={accountIcon}
          alt={t("account.title")}
          width={28}
          height={28}
        />
        <RABox
          component="span"
          display={{ xs: "none", lg: "flex" }}
          flexDirection="column"
          maxWidth="14rem"
          textAlign="left"
        >
          <RATypography
            variant="button"
            fontWeight="medium"
            lineHeight={1.25}
            noWrap
          >
            {name}
          </RATypography>
          <RATypography variant="caption" color="text" noWrap>
            {role}
          </RATypography>
          {department && (
            <RATypography variant="caption" color="text" noWrap>
              {department}
            </RATypography>
          )}
        </RABox>
      </IconButton>

      <Popover
        open={isOpen}
        anchorEl={anchorElement}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{
          role: "dialog",
          "aria-label": t("account.title"),
          sx: {
            minWidth: 260,
            maxWidth: 360,
            mt: 1,
            bgcolor: "background.paper",
            border: 1,
            borderColor: "divider",
          },
        }}
      >
        <RABox display="flex" alignItems="center" gap={2} p={2}>
          <img src={accountIcon} alt="" width={48} height={48} />
          <RABox sx={{ overflowWrap: "anywhere" }}>
            {name && <RATypography variant="h6">{name}</RATypography>}
            <AccountDetail
              icon="badge"
              label={t("account.role")}
              value={role}
            />
            {department && (
              <AccountDetail
                icon="apartment"
                label={t("account.department")}
                value={department}
              />
            )}
          </RABox>
        </RABox>

        <Divider sx={{ my: 0 }} />

        <RABox p={1}>
          <LanguageMenu />
          <AccountAction
            icon={<Icon fontSize="medium">logout</Icon>}
            label={t("account.logout")}
            onClick={handleLogout}
          />
        </RABox>
      </Popover>
    </>
  );
}
