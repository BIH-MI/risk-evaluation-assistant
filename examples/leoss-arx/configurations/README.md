# Configurations

The programs read all requirements from the files in this folder:

| File | Content |
| --- | --- |
| [`assessments.csv`](assessments.csv) | Results of the assessments in REA: weighted scores, levels, thresholds and attack probabilities |
| [`requirements.csv`](requirements.csv) | The four requirements that follow from these assessments |
| [`attributes.csv`](attributes.csv) | Classification of the 16 attributes in REA and their role in ARX |
| [`sensitivity.csv`](sensitivity.csv) | 36 other requirements for the sensitivity analysis and three requirements with a single criterion |

REA does not export these files. The values from REA were transferred by hand.

## From the assessment to ARX

1. **Dataset assessment:** The answers lead to a level of the impact, which determines the overall risk threshold.
2. **Recipient assessment:** For the Trusted Institute, the levels of controls and likelihood determine the attack probability. For open data, REA always assumes a probability of 100%.
3. **Risk limit:** The overall risk threshold is divided by the attack probability. The result is limited to 100%. REA calls it the recommended anonymization threshold.
4. **Class size:** For open data, REA limits the maximum risk. The class size is the smallest whole number *k* with 1/*k* ≤ risk limit. For the Trusted Institute, REA limits the average risk and adds a fixed class size of 3.
5. **ARX:** The class size becomes the criterion `KAnonymity`. The limit for the average risk becomes the criterion `AverageReidentificationRisk`.

Both configurations have the version 1. The sources of all values are part of this repository:

| Step | Source |
| --- | --- |
| Questions, weights, scores, boundaries, thresholds and attack probabilities | [`el-emam-config.json`](../../../backend/src/main/resources/data/el-emam-config.json), [`sphn-config.json`](../../../backend/src/main/resources/data/sphn-config.json) |
| Classification of the attributes | [`LeossDatasetSeeder.java`](../../../backend/src/main/java/org/bihealth/mi/risk_assessment_api/config/demo/leoss/LeossDatasetSeeder.java) |
| Answers about the dataset | [`LeossAssessmentSeeder.java`](../../../backend/src/main/java/org/bihealth/mi/risk_assessment_api/config/demo/leoss/LeossAssessmentSeeder.java) |
| Answers about the trusted institute | [`DemoRecipientSeeder.java`](../../../backend/src/main/java/org/bihealth/mi/risk_assessment_api/config/demo/shared/DemoRecipientSeeder.java) |
| Release models of the scenarios | [`DemoDataSharingActivitySeeder.java`](../../../backend/src/main/java/org/bihealth/mi/risk_assessment_api/config/demo/shared/DemoDataSharingActivitySeeder.java) |
| Calculation of the requirements | [`RiskComputationService.java`](../../../backend/src/main/java/org/bihealth/mi/risk_assessment_api/utils/RiskComputationService.java) |
| Fixed class size of 3 | [`ConfigurationVersion.java`](../../../backend/src/main/java/org/bihealth/mi/risk_assessment_api/model/configuration/ConfigurationVersion.java) |

## Verification

| Values | How they were verified |
| --- | --- |
| Levels, thresholds, attack probabilities, risk limits and class sizes | Equal to the reports that REA exported for these four activities, and calculated again from the sources above |
| Weighted scores | Only calculated from the answers and weights in the sources above, because the exported reports do not contain them |

No value remains unverified. The exported reports are not part of this repository. The analysis also checks that `requirements.csv` matches `assessments.csv` and follows the rules above.

The answers are assumptions for a demonstration. They do not describe a real institution, and they do not match the modified dataset in every detail. The SPHN assessment assumes shifted dates, the year of birth and the region of a patient. The modified dataset contains exact but artificial dates, exact ages and no region.
