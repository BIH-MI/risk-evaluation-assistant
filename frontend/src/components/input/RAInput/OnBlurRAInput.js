import React, { useState, useEffect, forwardRef } from 'react';
import PropTypes from 'prop-types';
import RAInput from './index';

/**
 * Like RAInput, but calls onCommit(value) only for a changed value, when the field loses
 * the focus or Enter is pressed. If onCommit returns false, the value is rejected and the
 * field shows the previous one again.
 */
const OnBlurRAInput = forwardRef(function OnBlurRAInput(
    { value, onCommit, ...props },
    ref
) {
    const [innerValue, setInnerValue] = useState(value ?? '');

    useEffect(() => {
        setInnerValue(value ?? '');
    }, [value]);

    const commitChange = () => {
        const isChanged = String(innerValue) !== String(value ?? '');
        const isRejected = isChanged && onCommit(innerValue) === false;
        if (isRejected) setInnerValue(value ?? '');
        return !isRejected;
    };

    // Enter submits a form without leaving the field. After a rejected value, the user
    // has to see the error first.
    const commitOnEnter = e => {
        if (e.key === 'Enter' && !props.multiline && !commitChange()) e.preventDefault();
    };

    return (
        <RAInput
            {...props}
            ref={ref}
            value={innerValue}
            onChange={e => setInnerValue(e.target.value)}
            onBlur={commitChange}
            onKeyDown={commitOnEnter}
        />
    );
});

OnBlurRAInput.propTypes = {
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    onCommit: PropTypes.func.isRequired,
};

OnBlurRAInput.defaultProps = {
    value: '',
};

export default OnBlurRAInput;