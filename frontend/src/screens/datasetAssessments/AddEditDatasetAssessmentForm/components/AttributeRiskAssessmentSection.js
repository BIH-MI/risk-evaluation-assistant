import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import DatasetTablesAssessment from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment";
import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import PreviousAssessmentSection from "./PreviousAssessmentSection";
import { buildAttributeEvidence } from "../../evidence/buildAttributeEvidence";
import { copyPreviousScores } from "../utils/previousAssessment";

/** Scores of all attributes, which can be copied from an earlier assessment. */
function AttributeRiskAssessmentSection({
  dataset,
  previousAssessments,
  tables,
  setTables,
  scoringSystem,
  isReadOnly,
}) {
  const { t } = useTranslation();
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(null);

  // The first assessment is preselected, also after another dataset was selected.
  const selectedAssessment =
    previousAssessments.find(({ id }) => id === selectedAssessmentId) ??
    previousAssessments[0];

  const attributeEvidenceById = useMemo(
    () => buildAttributeEvidence({ dataset }),
    [dataset]
  );

  const handleCopyScores = () =>
    setTables((currentTables) =>
      copyPreviousScores(currentTables, selectedAssessment, scoringSystem)
    );

  return (
    <RABox>
      <RATypography variant="h6" align="center" mb={2}>
        {t("datasetAssessments.form.attributeRiskAssessment")}
      </RATypography>

      {!isReadOnly && selectedAssessment && (
        <PreviousAssessmentSection
          previousAssessments={previousAssessments}
          selectedAssessment={selectedAssessment}
          onSelectedAssessmentIdChange={setSelectedAssessmentId}
          scoringSystem={scoringSystem}
          onCopyScores={handleCopyScores}
        />
      )}

      <DatasetTablesAssessment
        tables={tables}
        setTables={setTables}
        isReadOnly={isReadOnly}
        scoringSystem={scoringSystem}
        attributeEvidenceById={attributeEvidenceById}
      />
    </RABox>
  );
}

export default AttributeRiskAssessmentSection;
