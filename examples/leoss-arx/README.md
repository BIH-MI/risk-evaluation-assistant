# Risk-based anonymization with REA and ARX

## Overview

This example applies anonymization requirements of the Risk Evaluation Assistant (REA) to a dataset with COVID-19 patients. REA provides the risk requirements, [ARX](https://arx.deidentifier.org) anonymizes the data, and R verifies the privacy risks independently and evaluates the results. The requirements were transferred from REA by hand, so the example runs without a REA installation.

## Requirements

| Software | Version | Installation |
| --- | --- | --- |
| [Java Development Kit (JDK)](https://adoptium.net) | 17 or later | Manual |
| [R](https://cran.r-project.org) | 4.3 or later | Manual |
| [Pandoc](https://pandoc.org/installing.html) | 2.12 or later | Manual, or as a part of RStudio or Quarto |
| Bash, Git and curl | Any | Usually part of macOS and Linux |
| [ARX](https://github.com/arx-deidentifier/arx/releases/tag/v3.9.1) | 3.9.1 | Automatic |
| R packages | [`renv.lock`](analysis/renv.lock) | Automatic |

The first run downloads the automatic dependencies (about 100 MB) into this folder. The example was tested on macOS and Ubuntu 22.04, but not on Windows.

On Linux, the R packages may have to be compiled. Ubuntu 22.04 needs the following system packages. Its own versions of R and Pandoc are too old.

```bash
sudo apt install build-essential curl git openjdk-17-jdk-headless libfontconfig1-dev libfreetype6-dev \
  libfribidi-dev libharfbuzz-dev libjpeg-dev libpng-dev libtiff5-dev libuv1-dev libwebp-dev
```

## Quick start

1. Download the repository and open the folder of the example:

   ```bash
   git clone --branch rea-ipc-2025 https://github.com/BIH-MI/risk-evaluation-assistant.git
   cd risk-evaluation-assistant/examples/leoss-arx
   ```

   In an existing copy of the repository, switch to the branch `rea-ipc-2025` and run `cd examples/leoss-arx`.

2. Prepare the input file `LEOSS_dataset_v3.csv`:

   This example uses a modified version of the LEOSS Public Use File containing 10,020 records and 16 attributes. The input dataset is not included in this repository. Reproducing the reported results requires the same dataset version. See [`data/README.md`](data/README.md) for the format and the origin of the file.

3. Run the complete analysis. **Each run first deletes the previous results in `output`.** Copy the results that you want to keep.

   ```bash
   ./run_all.sh "/path/to/LEOSS_dataset_v3.csv"
   ```

   The path is not necessary if the file is in the folder `data`:

   ```bash
   ./run_all.sh
   ```

4. Open the report on macOS:

   ```bash
   open output/report.html
   ```

   or on Linux:

   ```bash
   xdg-open output/report.html
   ```

Two other commands run only a part of the analysis and also replace existing results:

- `./run.sh "/path/to/LEOSS_dataset_v3.csv"` only creates the four anonymized datasets.
- `Rscript --vanilla analysis/run_analysis.R` creates the figures, tables and report again from existing results, without the dataset.

### Troubleshooting

- **JDK not found:** A Java runtime without the compiler `javac` is not sufficient.
- **R package not installed:** Check the internet connection. On Linux, also check the system packages above.
- **Wrong dataset version:** The original Public Use File cannot be used. Programs such as Excel can change the file when they save it.
- **Existing results do not match the current files:** Run `run_all.sh` with the dataset again.

## Scenarios

Each scenario was assessed with two risk configurations of REA. The class size is the minimum number of records with the same age, sex and date of diagnosis.

| Scenario | Configuration | Risk limit | Class size |
| --- | --- | --- | --- |
| Trusted Institute | El Emam | 60% (average risk) | 3 |
| Trusted Institute | SPHN | 25% (average risk) | 3 |
| Open Data Release | El Emam | 9% (maximum risk) | 12 |
| Open Data Release | SPHN | 7.5% (maximum risk) | 14 |

[`configurations/README.md`](configurations/README.md) explains how these requirements were derived. The results are in the report and, in short form, in [`results/summary.csv`](results/summary.csv).

## Generated files

| Path in `output` | Content |
| --- | --- |
| `report.html` | Complete report with methods, results and limitations |
| `figures/` | Eight figures and one combined figure as PDF, SVG, PNG and TIFF |
| `tables/` | Nine tables as CSV and in one editable Word document |
| `publication/` | Candidates for the figures, tables and captions of an article |
| `results/` | All results as CSV without rounding, including checksums |
| `sessionInfo.txt` | Versions of R and its packages |
| `releases/` | **Private:** four anonymized datasets with one row per patient |

Git ignores the folder `output`. Do not share `output/releases`. A passed check does not mean that these files can be published.

## Reproducibility

The scripts check the dataset and ARX with checksums and install fixed versions of the R packages. They compare the main results with [`results/summary.csv`](results/summary.csv). The same dataset version leads to the same results. Only the runtimes and the date of the report change. On another operating system, the last decimals of some values and the font of the figures can also differ. Without the dataset, the programs and the reference results can be read, but the results cannot be reproduced.

## References

- LEOSS Public Use File: Jakob CEM et al. Zenodo; 2020. [doi:10.5281/zenodo.4059716](https://doi.org/10.5281/zenodo.4059716)
- ARX: Prasser F et al. Softw Pract Exp. 2020;50(7):1277–1304. [doi:10.1002/spe.2812](https://doi.org/10.1002/spe.2812)
- El Emam K. [De-identifying health data for secondary use](https://www.ehealthinformation.ca/web/default/files/wp-files/2008-A-framework.pdf). 2008.
- IPC. [De-identification Guidelines for Structured Data](https://www.ipc.on.ca/en/media/5946/download). 2025.
- SPHN. [Risk assessment template](https://sphn.ch/wp-content/uploads/2025/08/Template-risk-assessment-v2.1.2.xlsx). Version 2.1.2. 2025.

The report contains the complete references.
