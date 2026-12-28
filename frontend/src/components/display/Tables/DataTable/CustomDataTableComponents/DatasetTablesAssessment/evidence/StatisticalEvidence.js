import React from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import { getStatisticsRows } from "features/attributeProfiling/getStatisticsRows";
import {
  EvidenceMetricRow,
  EvidenceSection,
  EvidenceTooltipContainer,
} from "./EvidencePrimitives";

/**
 * Aggregate statistics of one attribute. Values that were never calculated, e.g.
 * for datasets registered before profiling existed, are shown as N/A.
 */
function StatisticalEvidence({ attributeName, statistics }) {
  const { t } = useTranslation();

  return (
    <EvidenceTooltipContainer>
      <EvidenceSection title={attributeName}>
        {getStatisticsRows({ statistics, t }).map(({ key, label, value }) => (
          <EvidenceMetricRow key={key} label={label} value={value} />
        ))}
      </EvidenceSection>
    </EvidenceTooltipContainer>
  );
}

StatisticalEvidence.propTypes = {
  attributeName: PropTypes.string.isRequired,
  statistics: PropTypes.object.isRequired,
};

export default StatisticalEvidence;
