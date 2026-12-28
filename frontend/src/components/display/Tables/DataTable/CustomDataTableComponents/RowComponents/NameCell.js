import React, { useState, useEffect, useRef } from 'react';
import { Tooltip } from '@mui/material';
import RAInput from 'components/input/RAInput';
import RABox from 'components/layout/RABox';
import { sxInput } from './styles';

export function NameCell({
    initialValue,
    onCommit = () => {},
    disabled = false,
    tooltip = '',
}) {
    const [text, setText] = useState(initialValue || '');
    const ref = useRef(null);
    useEffect(() => setText(initialValue || ''), [initialValue]);
    const commitChange = () => {
        if (text !== (initialValue || '')) onCommit(text);
    };
    // Enter submits a form without leaving the field.
    const commitOnEnter = e => {
        if (e.key === 'Enter') commitChange();
    };

    const input = (
        <RAInput
            variant="outlined"
            size="small"
            value={text}
            onChange={e => setText(e.target.value)}
            onBlur={commitChange}
            onKeyDown={commitOnEnter}
            inputProps={{ 'data-cell': true }}
            inputRef={ref}
            disabled={disabled}
            fullWidth
            sx={sxInput}
        />
    );

    if (!tooltip) {
        return input;
    }

    return (
        <Tooltip title={tooltip} arrow placement="top">
            <RABox component="span" display="block" width="100%">
                {input}
            </RABox>
        </Tooltip>
    );
}

export const MemoNameCell = React.memo(NameCell);
