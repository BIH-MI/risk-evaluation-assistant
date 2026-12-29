import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import PropTypes from "prop-types";
import AppBar from "@mui/material/AppBar";
import Icon from "@mui/material/Icon";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import RABox from "components/layout/RABox";
import Breadcrumbs from "components/navigation/Breadcrumbs";

import {
  keyboardFocus,
  navbar,
  navbarContainer,
  navbarMenuButton,
  navbarRow,
} from "components/navigation/Navbars/DashboardNavbar/styles";
import AccountMenu from "./AccountMenu";

import {
  setMiniSidenav,
  setOpenConfigurator,
  setTransparentNavbar,
  useMaterialUIController,
} from "context";

function DashboardNavbar({ title, routes, absolute, light, isMini }) {
  const { t } = useTranslation();
  const [navbarType, setNavbarType] = useState();
  const [controller, dispatch] = useMaterialUIController();
  const {
    miniSidenav,
    transparentNavbar,
    fixedNavbar,
    darkMode,
    openConfigurator,
  } = controller;

  const { pathname } = useLocation();

  useEffect(() => {
    if (fixedNavbar) {
      setNavbarType("sticky");
    } else {
      setNavbarType("static");
    }
    setTransparentNavbar(dispatch, false);
  }, [dispatch, fixedNavbar]);

  const handleMiniSidenav = () => setMiniSidenav(dispatch, !miniSidenav);
  const handleThemeClick = () =>
    setOpenConfigurator(dispatch, !openConfigurator);

  const iconsStyle = ({
    palette: { dark, white, text },
    functions: { rgba },
  }) => ({
    color: () => {
      let colorValue = light || darkMode ? white.main : dark.main;

      if (transparentNavbar && !light) {
        colorValue = darkMode ? rgba(text.main, 0.6) : text.main;
      }

      return colorValue;
    },
  });

  return (
    <AppBar
      position={absolute ? "absolute" : navbarType}
      color="inherit"
      sx={(theme) =>
        navbar(theme, { transparentNavbar, absolute, light, darkMode })
      }
    >
      <Toolbar sx={(theme) => navbarContainer(theme)}>
        <RABox
          color="inherit"
          mb={{ xs: 1, md: 0 }}
          sx={(theme) => navbarRow(theme, { isMini })}
        >
          <Breadcrumbs
            icon="home"
            title={title}
            pathname={pathname}
            routes={routes}
            light={light}
          />
        </RABox>
        {isMini ? null : (
          <RABox sx={(theme) => navbarRow(theme, { isMini })}>
            <RABox
              display="flex"
              alignItems="center"
              color={light ? "white" : "inherit"}
            >
              <IconButton
                size="small"
                disableRipple
                color="inherit"
                sx={navbarMenuButton}
                onClick={handleMiniSidenav}
              >
                <Icon sx={iconsStyle} fontSize="medium">
                  {miniSidenav ? "menu" : "menu_open"}
                </Icon>
              </IconButton>

              <IconButton
                size="small"
                disableRipple
                color="inherit"
                aria-label={t("account.theme")}
                aria-expanded={openConfigurator}
                sx={keyboardFocus}
                onClick={handleThemeClick}
              >
                <Icon sx={iconsStyle} fontSize="medium">
                  palette
                </Icon>
              </IconButton>

              <AccountMenu />
            </RABox>
          </RABox>
        )}
      </Toolbar>
    </AppBar>
  );
}

DashboardNavbar.defaultProps = {
  title: "",
  absolute: false,
  light: false,
  isMini: false,
};

DashboardNavbar.propTypes = {
  /** Translation key of the page title. */
  title: PropTypes.string,
  routes: PropTypes.arrayOf(PropTypes.object).isRequired,
  absolute: PropTypes.bool,
  light: PropTypes.bool,
  isMini: PropTypes.bool,
};

export default DashboardNavbar;
