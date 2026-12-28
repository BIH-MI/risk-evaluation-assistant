function navbar(theme, ownerState) {
    const { palette, boxShadows, functions, transitions, breakpoints, borders } = theme;
    const { transparentNavbar, absolute, light, darkMode } = ownerState;
  
    const { dark, white, text, transparent, background } = palette;
    const { navbarBoxShadow } = boxShadows;
    const { rgba, pxToRem } = functions;
    const { borderRadius } = borders;
  
    return {
      boxShadow: transparentNavbar || absolute ? "none" : navbarBoxShadow,
      backdropFilter: transparentNavbar || absolute ? "none" : `saturate(200%) blur(${pxToRem(30)})`,
      backgroundColor:
        transparentNavbar || absolute
          ? `${transparent.main} !important`
          : rgba(darkMode ? background.default : white.main, 0.8),
  
      color: () => {
        let color;
  
        if (light) {
          color = white.main;
        } else if (transparentNavbar) {
          color = text.main;
        } else {
          color = dark.main;
        }
  
        return color;
      },
      top: absolute ? 0 : pxToRem(12),
      minHeight: pxToRem(75),
      display: "grid",
      alignItems: "center",
      borderRadius: borderRadius.xl,
      paddingTop: pxToRem(8),
      paddingBottom: pxToRem(8),
      paddingRight: absolute ? pxToRem(8) : 0,
      paddingLeft: absolute ? pxToRem(16) : 0,
  
      "& > *": {
        transition: transitions.create("all", {
          easing: transitions.easing.easeInOut,
          duration: transitions.duration.standard,
        }),
      },
  
      "& .MuiToolbar-root": {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
  
        [breakpoints.up("sm")]: {
          minHeight: "auto",
          padding: `${pxToRem(4)} ${pxToRem(16)}`,
        },
      },
    };
  }
  
  const navbarContainer = ({ breakpoints }) => ({
    flexDirection: "column",
    alignItems: "flex-start",
    justifyContent: "space-between",
    pt: 0.5,
    pb: 0.5,
  
    [breakpoints.up("md")]: {
      flexDirection: "row",
      alignItems: "center",
      paddingTop: "0",
      paddingBottom: "0",
    },
  });
  
  const navbarRow = ({ breakpoints }, { isMini }) => ({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  
    [breakpoints.up("md")]: {
      justifyContent: isMini ? "space-between" : "stretch",
      width: isMini ? "100%" : "max-content",
    },
  
    [breakpoints.up("xl")]: {
      justifyContent: "stretch !important",
      width: "max-content !important",
    },
  });
  
  // Marks the button that is reached with the keyboard.
  const keyboardFocus = ({ functions: { pxToRem }, palette }) => ({
    "&.Mui-focusVisible": {
      outline: `${pxToRem(2)} solid ${palette.info.main}`,
    },
  });

  const navbarAccountButton = (theme) => ({
    gap: 1,
    px: 1,
    borderRadius: theme.borders.borderRadius.md,
  
    // Without its padding, three lines of text do not make the navigation bar higher.
    [theme.breakpoints.up("lg")]: {
      py: 0,
    },

    ...keyboardFocus(theme),
  });

  const accountAction = (theme) => ({
    justifyContent: "flex-start",
    gap: 1.5,
    width: "100%",
    p: 1,
    borderRadius: theme.borders.borderRadius.md,
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.size.sm,
    color: theme.palette.text.main,

    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },

    ...keyboardFocus(theme),
  });

  // Opens and closes the sidebar at every width (see useSidenavDockable).
  const navbarMenuButton = () => ({
    display: "inline-block",
    lineHeight: 0,
  });
  
  export {
    accountAction,
    keyboardFocus,
    navbar,
    navbarAccountButton,
    navbarContainer,
    navbarMenuButton,
    navbarRow,
  };
  