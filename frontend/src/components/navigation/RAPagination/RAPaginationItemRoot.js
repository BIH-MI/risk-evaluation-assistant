import { styled } from "@mui/material/styles";

import RAButton from "components/input/RAButton";

export default styled(RAButton)(({ theme, ownerState }) => {
  const { borders, functions, typography, palette } = theme;
  const { variant, paginationSize, active } = ownerState;

  const { borderColor } = borders;
  const { pxToRem, rgba } = functions;
  const { fontWeightRegular, size: fontSize } = typography;
  const { info, text } = palette;

  // width, height, minWidth and minHeight values
  let sizeValue = pxToRem(36);

  if (paginationSize === "small") {
    sizeValue = pxToRem(30);
  } else if (paginationSize === "large") {
    sizeValue = pxToRem(46);
  }

  return {
    ...(!active && { color: text.main }),
    borderColor,
    margin: `0 ${pxToRem(2)}`,
    pointerEvents: active ? "none" : "auto",
    fontWeight: fontWeightRegular,
    fontSize: fontSize.sm,
    width: sizeValue,
    minWidth: sizeValue,
    height: sizeValue,
    minHeight: sizeValue,

    "&:hover, &:focus, &:active": {
      transform: "none",
      boxShadow:
        (variant !== "gradient" || variant !== "contained") &&
        "none !important",
      opacity: "1 !important",
    },

    "&:hover": {
      backgroundColor: rgba(text.main, 0.12),
      borderColor,
    },

    "&.Mui-focusVisible": {
      outline: `${pxToRem(2)} solid ${info.main}`,
      outlineOffset: pxToRem(2),
    },
  };
});
