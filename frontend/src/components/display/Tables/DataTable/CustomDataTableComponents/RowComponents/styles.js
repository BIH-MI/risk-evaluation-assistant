export const sxInput = {
    '& .MuiOutlinedInput-root': {
        fontSize: '2rem',
        height: 45,
        '&.Mui-disabled': {
            backgroundColor: 'transparent',
        }
    },
    '& .MuiOutlinedInput-input': {
        padding: '15px',
        textAlign: 'left',
        '&.Mui-disabled': {
            color: 'dark.main',
            WebkitTextFillColor: 'currentColor',
            opacity: 1,
        }
    },
    width: '100%'
};

export const sxSelect = {
    '& .MuiOutlinedInput-root': {
        height: 42,
        padding: 0,
        '&.Mui-disabled': {
            backgroundColor: 'transparent',
        }
    },
    '& .MuiOutlinedInput-input': {
        textAlign: 'left',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        padding: '8px !important',
        '&.Mui-disabled': {
            color: 'dark.main',
            WebkitTextFillColor: 'currentColor',
            opacity: 1,
        }
    },
    '& .MuiSelect-icon': {
        '&.Mui-disabled': {
            color: 'dark.main',
            opacity: 1
        }
    },
    width: '116px'
};

/** Select with icons (see IconSelect); as high as the name input beside it. */
export const sxIconSelect = {
    '& .MuiOutlinedInput-root': {
        height: 45,
    },
    '& .MuiSelect-select': {
        display: 'flex',
        // The theme sets the padding with !important. The right side is for the arrow.
        padding: '11px 28px 11px 8px !important',
        // Keeps the color of the label, so the value stays readable.
        '&.Mui-disabled': {
            WebkitTextFillColor: 'currentColor',
        },
    },
    // The theme hides the arrow and ties the size of icons to the font size.
    '& .MuiSelect-icon': {
        display: 'block',
        right: 4,
        fontSize: '1.5rem !important',
    },
    '& .MuiFormHelperText-root': {
        mx: 0.5,
    },
};

/**
 * Menu of the select with icons. MUI measures the field when the menu opens and uses
 * its width as minimum width, so without a width of its own the menu is as wide as
 * the field. The smaller padding leaves room for the labels.
 */
export const sxIconSelectMenu = {
    width: 0,
    px: 0.5,
    '& .MuiMenuItem-root': {
        minWidth: 0,
        px: 0.5,
    },
};
