import React from "react";
import PropTypes from "prop-types";
import { useTheme } from "@mui/material/styles";

// Upper half of a circle around the pivot of the needle at (22, 21), from left to right.
const ARC = {
  d: "M 5 21 A 17 17 0 0 1 39 21",
  fill: "none",
  strokeWidth: 5,
};

/**
 * Small speedometer for a share from 0 to 1. The needle points to the left at 0, upwards
 * at 0.5 and to the right at 1. Without a share, only the empty arc is visible.
 *
 * The share is not rounded. The arc is blue at every position, because the gauge shows an
 * amount and not a risk. The parent provides the text, also for screen readers.
 */
export default function ContributionGauge({ share }) {
  const { palette } = useTheme();
  // While a configuration is edited, a negative weight can lead to shares off the scale.
  const position = Math.min(Math.max(share, 0), 1);

  return (
    <svg width={44} height={24} viewBox="0 0 44 24" aria-hidden="true">
      <path {...ARC} stroke={palette.divider} />
      {Number.isFinite(share) && (
        <>
          {/* The arc counts as 1 unit long, so the dash covers exactly the share. */}
          <path
            {...ARC}
            stroke={palette.info.main}
            pathLength={1}
            strokeDasharray={`${position} 1`}
          />
          <g
            fill={palette.text.primary}
            transform={`rotate(${position * 180} 22 21)`}
          >
            <path d="M 8 21 L 22 19 L 22 23 Z" />
            <circle cx={22} cy={21} r={2.5} />
          </g>
        </>
      )}
    </svg>
  );
}

ContributionGauge.propTypes = {
  /** Fraction from 0 to 1; null if it is unknown. */
  share: PropTypes.number,
};

ContributionGauge.defaultProps = { share: null };
