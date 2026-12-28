import PropTypes from "prop-types";
import { FormControlLabel, Radio } from "@mui/material";

import FieldVersion, { changePropType } from "./FieldVersion";

/** One of the two values that the user can choose for a field changed on both sides. */
export default function ConflictChoice({
  change,
  version,
  versionTitle,
  isChosen,
  onChoose,
}) {
  const valueId = `${change.key}-${version}`;
  // The table shows this context outside of the radio button.
  const name = [change.attribute, change.label, versionTitle]
    .filter(Boolean)
    .join(", ");

  return (
    <FormControlLabel
      disableTypography
      control={
        <Radio
          disableRipple
          size="small"
          color="info"
          name={change.key}
          checked={isChosen}
          onChange={onChoose}
          inputProps={{ "aria-label": name, "aria-describedby": valueId }}
        />
      }
      label={
        <span id={valueId}>
          <FieldVersion change={change} version={version} />
        </span>
      }
      sx={{
        m: 0,
        alignItems: "flex-start",
        "& .MuiRadio-root": { p: 0, mr: 1 },
      }}
    />
  );
}

ConflictChoice.propTypes = {
  change: changePropType.isRequired,
  version: PropTypes.oneOf(["saved", "own"]).isRequired,
  versionTitle: PropTypes.string.isRequired,
  isChosen: PropTypes.bool.isRequired,
  onChoose: PropTypes.func.isRequired,
};
