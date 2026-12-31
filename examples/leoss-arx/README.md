# LEOSS Anonymization Example

This example applies anonymization requirements from REA with an external tool. It anonymizes a modified version of the LEOSS Public Use File with the Java API of [ARX](https://arx.deidentifier.org) 3.9.1, for two release scenarios and two risk configurations.

| Who | Decides |
| --- | --- |
| REA | Risk threshold, minimum class size and classification of the attributes |
| Researcher | Generalization levels, suppression limit and quality model |
| ARX | Which levels are used and which records are suppressed |

The example does not need a running REA installation. The requirements and classifications were copied from REA by hand, because REA does not export them in this format.

## Run the Example

You need:

- macOS or Linux with `curl`
- a Java Development Kit (JDK), version 17 or later; Maven is not required
- the input file, which is not part of this repository (see [data/README.md](data/README.md))

```bash
cd examples/leoss-arx
./run.sh /path/to/LEOSS_dataset_v3.csv
```

Without a path, the script reads `data/LEOSS_dataset_v3.csv`.

ARX is not available from Maven Central. The first run therefore downloads the library from the [official ARX release](https://github.com/arx-deidentifier/arx/releases/tag/v3.9.1) and verifies its checksum. Without internet access, place the file `libarx-3.9.1.jar` in the folder `lib` yourself. The data are processed on your computer only.

Every run writes new files to the folder `output`, which Git ignores:

- `summary.csv` contains one row with aggregate results for each of the four runs.
- `<scenario>_<configuration>.csv` contains the anonymized records. Do not publish these files without your own review.

If a release does not meet its requirement, the script deletes it and ends with an error.

## Requirements from REA

[`configurations/requirements.csv`](configurations/requirements.csv) contains the four requirements. REA divides the accepted overall risk by the probability of an attack. The result limits the re-identification risk of the released data.

| Scenario | Configuration | Overall risk | Attack probability | Risk threshold | Class size | Privacy models in ARX |
| --- | --- | --- | --- | --- | --- | --- |
| Trusted Institute | El Emam | 9% | 15% | 60% (average) | 3 | `AverageReidentificationRisk(0.6)`, `KAnonymity(3)` |
| Trusted Institute | SPHN | 7.5% | 30% | 25% (average) | 3 | `AverageReidentificationRisk(0.25)`, `KAnonymity(3)` |
| Open Data Release | El Emam | 9% | 100% | 9% (maximum) | 12 | `KAnonymity(12)` |
| Open Data Release | SPHN | 7.5% | 100% | 7.5% (maximum) | 14 | `KAnonymity(14)` |

**Scenarios.** They belong to the example data of REA. In the scenario Trusted Institute, only an assessed academic institute with strong safeguards receives the data. REA limits the average risk of all records. In the scenario Open Data Release, everyone can access the data. REA assumes that an attack takes place and limits the risk of every single record. The class size is the smallest whole number *k* with 1/*k* ≤ threshold.

**Configurations.** Both are included in REA and were used in version 1. The El Emam Risk Exposure Model combines questions adapted from El Emam with attack probabilities and risk thresholds of the IPC guidelines from 2025. The SPHN Risk Assessment Framework (v2.1.2) uses the questions and weights of the SPHN template. REA adapted both, so the results are not official results of these frameworks.

## Attributes

[`configurations/attributes.csv`](configurations/attributes.csv) contains the classification of each column in REA, its name in REA and its role in ARX.

| Classification in REA | Columns | Treatment |
| --- | --- | --- |
| Direct identifier | `Insurance.number` | Removed before the anonymization |
| Quasi-identifier | `Age.at.diagnosis`, `Sex`, `Date.of.Diagnosis` | Generalized by ARX |
| Sensitive attribute | `Critical.phase`, both `Vasopressors` columns, `Invasive.ventilation.in.critical.phase`, `Last.known.patient.status` | Released unchanged |
| None of these | The other seven columns | Released unchanged |

The sensitive attributes stay unchanged because the requirements only limit the risk of re-identification. In ARX, a sensitive attribute needs an additional privacy model such as l-diversity, which REA does not ask for.

## Settings Chosen for This Experiment

REA does not determine the following settings.

**Generalization.** All values of a column get the same level. The program applies these rules to the values that occur in the input:

| Level | Age | Sex | Date of diagnosis |
| --- | --- | --- | --- |
| 0 | Exact | Exact | Day |
| 1 | 5 years, such as `45-49` | Removed | Month, such as `2020-03` |
| 2 | 10 years, such as `40-49` | | Quarter, such as `2020-Q1` |
| 3 | 20 years, such as `40-59` | | Half-year, such as `2020-H1` |
| 4 | 40 years, such as `40-79` | | Year |
| 5 | Removed | | Removed |

**Suppression.** ARX may suppress at most 10% of the records. The program leaves suppressed records out of the released file.

**Quality.** The loss metric of ARX measures how much information the quasi-identifiers lose, from 0 (unchanged) to 1 (everything removed). Generalization and suppression have the same weight, and the three columns are combined with the geometric mean.

**Search.** Of all 72 combinations of levels, ARX selects the one that meets the requirement with the lowest information loss. It was unique in all four runs.

## Results

[`results/summary.csv`](results/summary.csv) contains the reference results for the 10,020 records of the input file.

| Scenario | Configuration | Retained records | Average risk | Maximum risk | Smallest class | Age | Sex | Date | Information loss |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Trusted Institute | El Emam | 9,921 (99.0%) | 4.87% | 33.33% | 3 | 5 years | Exact | Month | 0.041 |
| Trusted Institute | SPHN | 9,921 (99.0%) | 4.87% | 33.33% | 3 | 5 years | Exact | Month | 0.041 |
| Open Data Release | El Emam | 9,866 (98.5%) | 1.30% | 8.33% | 12 | 20 years | Exact | Month | 0.095 |
| Open Data Release | SPHN | 9,842 (98.2%) | 0.90% | 7.14% | 14 | 10 years | Exact | Quarter | 0.100 |

The file also contains runtimes. `anonymization_seconds` covers the search by ARX, and `total_seconds` also covers the preparation and verification of a release. The download and the compilation are not included. Runtimes depend on the computer.

This command compares your results with the reference results, without the runtimes:

```bash
diff <(cut -d, -f1-23 results/summary.csv) <(cut -d, -f1-23 output/summary.csv) && echo "Same results"
```

Both runs for the Trusted Institute produce the same release, because the class size of 3 is decisive. It already limits the average risk to 1/3, so the threshold of 60% can never have an effect. The threshold of 25% can have an effect in other datasets, but not in this one. The equal results do not show that the two configurations are equivalent.

## Verification

After each run, the program reads the released file and calculates the risks without ARX. Records with the same age, sex and date of diagnosis form an equivalence class.

- Average risk = number of classes / number of retained records
- Maximum risk = 1 / size of the smallest class

The program compares the unrounded values with the requirement. It also checks that the release is not empty and contains neither the direct identifier nor suppressed records.

## Limitations

- The risks assume that each person has one record and that an attacker knows the age, sex and date of diagnosis of a person in the data. Other attacks are not covered. A passed check does not prove anonymity.
- The sensitive attributes are not protected. If all records of a class have the same value, this value is revealed for everyone in the class.
- The input file is a modified version of the LEOSS Public Use File and partly artificial. The results do not apply to the original file. They are not clinical findings and do not describe the risk of real patients.
- Other hierarchies, suppression limits or quality models can lead to other results. For example, if the hierarchies contained all ages from 0 to 120 and all days of 2020 and 2021, ARX would select 10 years and quarters for the Open Data Release with the El Emam configuration.

## References

- Original LEOSS Public Use File: Jakob CEM, Kohlmayer F, Meurers T, Vehreschild JJ, Prasser F. Zenodo; 2020. [doi:10.5281/zenodo.4059716](https://doi.org/10.5281/zenodo.4059716) (CC BY 4.0)
- Anonymization of LEOSS: Jakob CEM, Kohlmayer F, Meurers T, Vehreschild JJ, Prasser F. Design and evaluation of a data anonymization pipeline to promote Open Science on COVID-19. Sci Data. 2020;7:435. [doi:10.1038/s41597-020-00773-y](https://doi.org/10.1038/s41597-020-00773-y)
- ARX: Prasser F, Eicher J, Spengler H, Bild R, Kuhn KA. Flexible data anonymization using ARX—current status and challenges ahead. Softw Pract Exp. 2020;50(7):1277–1304. [doi:10.1002/spe.2812](https://doi.org/10.1002/spe.2812). ARX is licensed under the Apache License 2.0.
- El Emam K. De-identifying health data for secondary use: a framework. Version 6. 2008. [PDF](https://www.ehealthinformation.ca/web/default/files/wp-files/2008-A-framework.pdf)
- Information and Privacy Commissioner of Ontario. De-identification Guidelines for Structured Data. 2025. [PDF](https://www.ipc.on.ca/en/media/5946/download)
- Swiss Personalized Health Network. Risk assessment template. Version 2.1.2. 2025. [XLSX](https://sphn.ch/wp-content/uploads/2025/08/Template-risk-assessment-v2.1.2.xlsx)

We thank the LEOSS study group for providing the original Public Use File.
