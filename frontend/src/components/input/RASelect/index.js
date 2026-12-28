import React from "react";
import PropTypes from "prop-types";
import { TextField, MenuItem } from "@mui/material";

// The theme hides the arrow of selects and ties the size of icons to the font size.
const arrowSx = {
    "& .MuiSelect-select": { pr: "40px !important" },
    "& .MuiSelect-icon": {
        display: "block",
        right: 12,
        fontSize: "1.5rem !important",
    },
};

/**
 * Dropdown with an arrow. Styles passed as `sx` take precedence over its own.
 *
 * A read-only dropdown looks the same but does not open, so its value stays readable.
 * `disabled` is meant for a dropdown that cannot be used yet.
 */
export default function RASelect({
                                     label,
                                     value,
                                     onChange,
                                     options,
                                     readOnly = false,
                                     fullWidth = false,
                                     sx = {},
                                     ...rest
                                 }) {
    return (
        <TextField
            select
            label={label}
            value={value}
            onChange={onChange}
            fullWidth={fullWidth}
            variant="outlined"
            size="small"
            InputProps={{ readOnly }}
            sx={[arrowSx, readOnly && { pointerEvents: "none" }, sx]}
            {...rest}
        >
            {options.map((opt) => (
                <MenuItem
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                    onClick={opt.onClick}
                >
                    {opt.label}
                </MenuItem>
            ))}
        </TextField>
    );
}

RASelect.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    onChange: PropTypes.func.isRequired,
    options: PropTypes.arrayOf(
        PropTypes.shape({
            value: PropTypes.any.isRequired,
            label: PropTypes.node.isRequired,
            disabled: PropTypes.bool,
            /** Runs also for the selected option, which does not call onChange. */
            onClick: PropTypes.func,
        })
    ).isRequired,
    readOnly: PropTypes.bool,
    fullWidth: PropTypes.bool,
    sx: PropTypes.object,
};
