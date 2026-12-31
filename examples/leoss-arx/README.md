# Risk-based anonymization with REA and ARX

## Overview

This example shows how requirements from the Risk Evaluation Assistant (REA) can be applied to a dataset and how the result can be checked. The dataset is a modified version of the LEOSS Public Use File with data of COVID-19 patients.

| Who | Task |
| --- | --- |
| REA | Assesses the attributes and the context of a release. The result is a limit for the re-identification risk and a minimum class size. |
| Researcher | Chooses the generalization levels, the suppression limit and the quality model. |
| [ARX](https://arx.deidentifier.org) | Applies the requirements and creates the anonymized datasets. |
| R | Calculates the risks of the anonymized datasets again without ARX and evaluates the loss of information. |

There are two release scenarios. Each scenario was assessed with two risk configurations of REA. This leads to four requirements and four anonymized datasets.

The example does not need a running REA installation. The requirements were copied from REA into a configuration file by hand. REA does not start ARX and does not export these files.

The analysis creates an HTML report with eight figures and nine tables. The figures and tables are also saved as separate files.

## Requirements

You have to install this software yourself:

| Software | Minimum version | Tested versions | Purpose |
| --- | --- | --- | --- |
| [Java Development Kit (JDK)](https://adoptium.net) | 17 | 17 and 26 | Runs the anonymization |
| [R](https://cran.r-project.org) | 4.3 | 4.3.0 and 4.6.1 | Runs the evaluation |
| [Pandoc](https://pandoc.org/installing.html) | 2.12 | 2.12 and 3.8.3 | Creates the HTML report |
| [Git](https://git-scm.com/downloads) | Any | 2.50.1 | Downloads this repository |
| [Bash](https://www.gnu.org/software/bash/) | 3.2 | 3.2 and 5.1 | Runs the scripts, part of macOS and most Linux systems |
| [curl](https://curl.se) | Any | 8.7.1 | Downloads ARX, part of macOS and many Linux systems |

These commands show the installed versions:

```bash
java -version
Rscript --version
pandoc --version
git --version
```

RStudio and Quarto contain Pandoc. The analysis finds this copy, although the command `pandoc --version` may not find it.

The first run downloads the following software automatically. It is stored in this folder and does not change your R installation.

| Software | Version | Purpose |
| --- | --- | --- |
| [ARX](https://github.com/arx-deidentifier/arx/releases/tag/v3.9.1) | 3.9.1 | Anonymizes the dataset |
| R packages | See [`renv.lock`](analysis/renv.lock) | Statistics, figures, tables and report |

The example was tested on macOS and Ubuntu, but not on Windows. You do not need REA, Docker, a database, RStudio or the graphical interface of ARX.

On Linux, the first run may have to compile the R packages. Ubuntu 22.04 needs these system packages:

```bash
sudo apt install build-essential curl git openjdk-17-jdk-headless libfontconfig1-dev libfreetype6-dev \
  libfribidi-dev libharfbuzz-dev libjpeg-dev libpng-dev libtiff5-dev libuv1-dev libwebp-dev
```

R and Pandoc from Ubuntu 22.04 are too old for this example. Install the versions from the websites in the first table.

## Quick start

1. Download the repository and open the folder of this example:

   ```bash
   git clone https://github.com/BIH-MI/risk-evaluation-assistant.git
   cd risk-evaluation-assistant/examples/leoss-arx
   ```

   If you already have the repository, only open the folder. If the folder does not exist, the example is not yet part of the main branch. In this case, run `git checkout rea-ipc-2025` in the folder `risk-evaluation-assistant` first.

2. Prepare the file `LEOSS_dataset_v3.csv`. It is not part of the repository (see [Input data](#input-data)).

3. Run the analysis with the path of this file:

   ```bash
   ./run_all.sh "/path/to/LEOSS_dataset_v3.csv"
   ```

4. Open the report on macOS:

   ```bash
   open output/report.html
   ```

   or on Linux:

   ```bash
   xdg-open output/report.html
   ```

A successful analysis ends with this summary. If the summary is missing, read the error message above it and see [Troubleshooting](#troubleshooting).

```text
Primary experiments:         4 of 4 meet their requirement
Evaluated transformations:   3,096 (43 requirements, 72 combinations of levels each)
Sensitivity configurations:  39
Figures and tables:          8 and 9
Privacy verification:        passed, the risks in R and Java are equal
Report:                      output/report.html
Total time:                  16 seconds
```

## Input data

This example uses a modified version of the LEOSS Public Use File containing 10,020 records and 16 attributes. The input dataset is not included in this repository. Reproducing the reported results requires the same dataset version.

You can pass the path of the file to the scripts, or you can copy the file into the folder `data`. In the second case, `./run_all.sh` does not need a path.

The scripts only read the file. They never change or delete it. All data are processed on your computer and are not sent to other services.

The original Public Use File from Zenodo cannot replace this file. [`data/README.md`](data/README.md) describes the differences, the format and how to check the file.

## Experimental scenarios

**Scenarios.** In the scenario Trusted Institute, only an assessed academic institute with strong safeguards receives the data. In the scenario Open Data Release, everyone can access the data. Both belong to the example data of REA.

**Configurations.** The El Emam Risk Exposure Model combines questions adapted from El Emam with attack probabilities and risk limits from the IPC guidelines. The SPHN Risk Assessment Framework uses the questions and weights of the SPHN template. REA adapted both, so the results are not official results of these frameworks.

**Requirements.** REA divides the accepted overall risk by the probability of an attack. The result is the limit for the re-identification risk of the released data.

| Scenario | Configuration | Accepted risk | Probability of an attack | Risk limit | Class size |
| --- | --- | --- | --- | --- | --- |
| Trusted Institute | El Emam | 9% | 15% | 60% (average risk) | 3 |
| Trusted Institute | SPHN | 7.5% | 30% | 25% (average risk) | 3 |
| Open Data Release | El Emam | 9% | 100% | 9% (maximum risk) | 12 |
| Open Data Release | SPHN | 7.5% | 100% | 7.5% (maximum risk) | 14 |

A class contains all records with the same age, sex and date of diagnosis. For the Trusted Institute, REA limits the average risk of all records and requires a class size of 3. For open data, REA assumes that an attack takes place and limits the risk of every single record. The class size is then the smallest whole number *k* with 1/*k* ≤ risk limit.

In ARX, the privacy model `KAnonymity` ensures the class size and `AverageReidentificationRisk` ensures the average risk. A class of 12 or 14 records already ensures the maximum risk.

**Columns.** The insurance number is removed. Age, sex and date of diagnosis are generalized. All other columns, including the sensitive attributes, are released unchanged.

**Settings of the researcher.** REA does not determine these settings:

- **Generalization:** Every value of a column gets the same level. Age can be exact, in groups of 5, 10, 20 or 40 years, or removed. Sex can be exact or removed. The date can be the day, month, quarter, half-year or year, or removed. This leads to 72 combinations.
- **Suppression:** ARX may remove up to 10% of the records.
- **Quality:** ARX selects the combination that meets the requirement with the lowest information loss, from 0 (no loss) to 1 (complete loss).

**Configuration files.** The programs read all requirements from these files:

| File in `configurations` | Content |
| --- | --- |
| [`requirements.csv`](configurations/requirements.csv) | The four requirements from REA |
| [`attributes.csv`](configurations/attributes.csv) | The classification of each column in REA and its treatment in ARX |
| [`sensitivity.csv`](configurations/sensitivity.csv) | 39 other requirements for the sensitivity analysis |

The four runs with the requirements from REA are the primary results. The sensitivity analysis is a supplement. It shows how the results depend on the requirements, but its limits are not recommendations.

## Running the analysis

Run these commands in the folder `examples/leoss-arx`:

| Command | Result | Needs the dataset |
| --- | --- | --- |
| `./run_all.sh "/path/to/LEOSS_dataset_v3.csv"` | Complete analysis with report | Yes |
| `./run.sh "/path/to/LEOSS_dataset_v3.csv"` | Only the four anonymized datasets | Yes |
| `Rscript analysis/run_analysis.R` | Figures, tables and report from existing results | No |
| `./run_all.sh --help` | Short help | No |

**First run.** The first run downloads ARX and the R packages (about 100 MB) and stores them in this folder (about 250 MB). In our tests, this run took about one minute on macOS. On Ubuntu, it took about three minutes because the R packages were compiled. Later runs use the stored files. They do not need the internet and took about 20 seconds.

**Progress.** The script shows the current step:

```text
[1/8] Checking the dependencies
[2/8] Validating the input dataset
[3/8] Running the four ARX configurations
[4/8] Evaluating all transformations and other requirements
[5/8] Verifying the privacy risks in R
[6/8] Estimating the statistical utility
[7/8] Creating the figures and tables
[8/8] Rendering the HTML report
```

If a step fails, the script stops with an error message and shows no summary.

**Existing results.** `Rscript analysis/run_analysis.R` is useful after a change of the report, the figures or the tables. It stops if the existing results do not belong to the current programs, configurations or dataset version.

## Generated results

All results are in the folder `output`:

| Path | Content | Individual records |
| --- | --- | --- |
| `report.html` | Complete report, can be opened without other files | No |
| `figures/` | Eight figures as PDF, SVG and PNG (600 dpi) | No |
| `tables/` | Nine tables as CSV and in one Word document | No |
| `results/` | All results as CSV files without rounding | No |
| `sessionInfo.txt` | Versions of R and its packages | No |
| `releases/` | The four anonymized datasets | **Yes** |

- **Keep the folder `releases` on your computer.** It contains one row per patient. A passed check does not mean that the files can be published.
- The other files only contain aggregate results. Check them yourself before you publish them.
- Git ignores the complete folder `output`.
- Every run of `run_all.sh` or `run.sh` first deletes the results of the previous run. Copy files that you want to keep to another folder. All files can be created again.

## Privacy and utility evaluation

[`results/summary.csv`](results/summary.csv) contains the reference results of the four primary runs:

| Scenario | Configuration | Retained records | Average risk | Maximum risk | Age | Date | Information loss |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Trusted Institute | El Emam | 9,921 (99.0%) | 4.87% | 33.33% | 5 years | Month | 0.041 |
| Trusted Institute | SPHN | 9,921 (99.0%) | 4.87% | 33.33% | 5 years | Month | 0.041 |
| Open Data Release | El Emam | 9,866 (98.5%) | 1.30% | 8.33% | 20 years | Month | 0.095 |
| Open Data Release | SPHN | 9,842 (98.2%) | 0.90% | 7.14% | 10 years | Quarter | 0.100 |

The report explains these results in five parts:

- **Verification:** R reads the anonymized datasets and calculates all class sizes and risks again. The average risk is the number of classes divided by the number of records. The maximum risk is 1 divided by the size of the smallest class.
- **Trade-off:** ARX evaluates all 72 combinations of levels for each requirement. This shows which combinations are possible and how their risk and information loss differ.
- **Privacy criteria:** The class size of 3 decides the results for the Trusted Institute. It already limits the average risk to 33.33%, so that the limit of 60% can never have an effect. The limit of 25% has no effect in this dataset. The equal results do not show that the two configurations are equivalent.
- **Sensitivity:** The analysis is repeated with other limits and class sizes.
- **Statistical utility:** A logistic regression is compared before and after the anonymization. This is a demonstration and not a medical finding.

Please note these limits:

- The risks assume that each person has one record and that an attacker knows the age, sex and date of diagnosis of a person. Other attacks are not covered. A passed check does not prove that the data are anonymous.
- Sensitive attributes are released unchanged. If all records of a class have the same value, this value is known for everyone in the class.
- The dataset is partly artificial. The results do not apply to the original LEOSS Public Use File and do not describe the risk of real patients.
- The settings of the researcher influence the results. For example, the generalization levels are based on the ages and dates that occur in the dataset. If they were based on all ages from 0 to 120 and all days of 2020 and 2021, ARX would select 10 years and quarters for the Open Data Release with the El Emam configuration. The other three releases would stay the same.
- The example does not validate the questions, weights and limits of REA.

## Reproducibility

- The scripts check the dataset and the ARX library with checksums. The R packages come from a repository with a fixed date.
- The same dataset version leads to the same results in every run. Only the runtimes and the date of the report change.
- Tests with macOS (R 4.6.1, Java 26) and Ubuntu 22.04 (R 4.3.0, Java 17) led to identical anonymized datasets. The results of the regression only differed by rounding errors (less than one in a billion).
- Section 13 of the report describes the computer, the software and the settings. `output/results/checksums.csv` contains the checksums of all configurations, programs, releases and results.
- Without the dataset, the results cannot be reproduced. The programs, the configurations and the reference results can still be read.

`run_all.sh` compares the primary results with the reference results. You can repeat this comparison without the runtimes:

```bash
diff <(cut -d, -f1-23 results/summary.csv) <(cut -d, -f1-23 output/results/summary.csv) && echo "Same results"
```

## Troubleshooting

| Problem | Solution |
| --- | --- |
| A Java Development Kit is required | Install a JDK, version 17 or later. A Java runtime without the compiler `javac` is not sufficient. Open a new terminal and check `javac -version`. |
| R was not found | Install R. Open a new terminal and check `Rscript --version`. |
| Pandoc is required | Install Pandoc, RStudio or Quarto. |
| ARX could not be downloaded | Check the internet connection. You can also download `libarx-3.9.1.jar` from the [ARX release](https://github.com/arx-deidentifier/arx/releases/tag/v3.9.1) and copy it into the folder `lib`. |
| The ARX file has a wrong checksum | The download is damaged or has another version. Delete the file in the folder `lib` and start the script again. |
| An R package cannot be installed | Check the internet connection and read the message of the package. On Linux, a system library may be missing (see [Requirements](#requirements)). Then start the script again. |
| The input file was not found | Check the path. Write it in quotation marks if it contains spaces. |
| The input file is not the dataset version of this analysis | The file has another version or was changed, for example by saving it in Excel. The original LEOSS Public Use File also leads to this message. Use the unchanged file (see [`data/README.md`](data/README.md)). |
| The columns of the input file differ from `attributes.csv` | The file has another format, such as the original LEOSS Public Use File. Compare it with [`data/README.md`](data/README.md). |
| The existing results do not match the current files | A program or a configuration was changed after the last run. Start `./run_all.sh` with the dataset. |
| The report cannot be created | Read the message above the error. The results, figures and tables are already saved. After the correction, `Rscript analysis/run_analysis.R` is sufficient. |
| A release does not meet its requirement | This must not happen with the unchanged files. The script deletes the release and stops. Check whether a file in `configurations` or `src` was changed. |
| ARX finds no solution | No combination of the generalization levels meets the requirement with a suppression of up to 10%. This does not happen with the unchanged files, but it can happen with other requirements or datasets. |

## References

- Original LEOSS Public Use File: Jakob CEM, Kohlmayer F, Meurers T, Vehreschild JJ, Prasser F. Zenodo; 2020. [doi:10.5281/zenodo.4059716](https://doi.org/10.5281/zenodo.4059716) (CC BY 4.0)
- Anonymization of LEOSS: Jakob CEM, Kohlmayer F, Meurers T, Vehreschild JJ, Prasser F. Design and evaluation of a data anonymization pipeline to promote Open Science on COVID-19. Sci Data. 2020;7:435. [doi:10.1038/s41597-020-00773-y](https://doi.org/10.1038/s41597-020-00773-y)
- ARX: Prasser F, Eicher J, Spengler H, Bild R, Kuhn KA. Flexible data anonymization using ARX—current status and challenges ahead. Softw Pract Exp. 2020;50(7):1277–1304. [doi:10.1002/spe.2812](https://doi.org/10.1002/spe.2812). ARX is licensed under the Apache License 2.0.
- El Emam K. De-identifying health data for secondary use: a framework. Version 6. 2008. [PDF](https://www.ehealthinformation.ca/web/default/files/wp-files/2008-A-framework.pdf)
- Information and Privacy Commissioner of Ontario (IPC). De-identification Guidelines for Structured Data. 2025. [PDF](https://www.ipc.on.ca/en/media/5946/download)
- Swiss Personalized Health Network (SPHN). Risk assessment template. Version 2.1.2. 2025. [XLSX](https://sphn.ch/wp-content/uploads/2025/08/Template-risk-assessment-v2.1.2.xlsx)

The report contains the complete list of references. We thank the LEOSS study group for providing the original Public Use File.
