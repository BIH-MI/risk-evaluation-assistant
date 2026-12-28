import { useState } from "react";
import { useAuth } from "react-oidc-context";
import { useTranslation } from "react-i18next";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { GB, DE } from "country-flag-icons/react/3x2";

import { savePreferredLanguage } from "utils/preferredLanguage";
import AccountAction from "./AccountAction";

/** Changes the language, which is also used the next time the user signs in. */
export default function LanguageMenu() {
  const { user } = useAuth();
  const { i18n, t } = useTranslation();
  const [anchorElement, setAnchorElement] = useState(null);

  const handleClose = () => setAnchorElement(null);

  const handleLanguageChange = (language) => {
    i18n.changeLanguage(language);
    savePreferredLanguage(language, user);
    handleClose();
  };

  return (
    <>
      <AccountAction
        label={t("account.language")}
        aria-haspopup="menu"
        onClick={(event) => setAnchorElement(event.currentTarget)}
        // Render the current active language flag instead of an Icon
        icon={
          i18n.language && i18n.language.startsWith("de") ? (
            <DE title="German" style={{ width: "20px", borderRadius: "2px" }} />
          ) : (
            <GB
              title="English"
              style={{ width: "20px", borderRadius: "2px" }}
            />
          )
        }
      />

      <Menu
        anchorEl={anchorElement}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "center",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "center",
        }}
        open={Boolean(anchorElement)}
        onClose={handleClose}
      >
        <MenuItem onClick={() => handleLanguageChange("en")}>
          <GB
            title="English"
            style={{ width: "20px", marginRight: "8px", borderRadius: "2px" }}
          />{" "}
          English
        </MenuItem>
        <MenuItem onClick={() => handleLanguageChange("de")}>
          <DE
            title="German"
            style={{ width: "20px", marginRight: "8px", borderRadius: "2px" }}
          />{" "}
          Deutsch
        </MenuItem>
      </Menu>
    </>
  );
}
