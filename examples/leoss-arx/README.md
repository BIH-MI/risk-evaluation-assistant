# Risk-based anonymization with REA and ARX

This example applies anonymization requirements of the Risk Evaluation Assistant (REA) to a dataset with COVID-19 patients. The first sections explain how to run it. The section [Implementation](#implementation) explains how the programs work.

- [Overview](#overview)
- [Requirements](#requirements)
- [Quick start](#quick-start) and [troubleshooting](#troubleshooting)
- [Scenarios and anonymization requirements](#scenarios-and-anonymization-requirements)
- [Implementation](#implementation): [workflow](#complete-workflow), [input](#input-data-and-configurations), [scripts](#execution-scripts), [Java](#java-implementation), [hierarchies](#generalization-hierarchies), [supplementary analysis](#supplementary-analysis), [R](#r-implementation), [privacy verification](#independent-privacy-verification), [statistical utility](#statistical-utility), [figures and tables](#figures-and-tables), [publication materials](#publication-materials), [HTML report](#html-report)
- [Generated files](#generated-files)
- [Reproducibility](#reproducibility)
- [Limitations](#limitations)
- [References](#references)

## Overview

The example consists of three parts with separate tasks:

| Part | Task |
| --- | --- |
| REA | Determines the anonymization requirements |
| Java and [ARX](https://arx.deidentifier.org) | Apply the requirements to the dataset |
| R | Verifies the privacy risks independently and evaluates the results |

REA determines the requirements, but it does not anonymize the dataset. It also does not calculate the achieved risks in this example. The requirements were transferred from REA by hand, so the example runs without a REA installation.

All calculations run on your computer. The scripts download ARX and the R packages, but they do not send the dataset or the results to another computer.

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

## Scenarios and anonymization requirements

The example contains two scenarios. In the scenario Trusted Institute, only an assessed academic institute with strong safeguards receives the data. In the scenario Open Data Release, everyone can access the data.

Each scenario was assessed with two risk configurations of REA:

- El Emam: The questions were adapted from El Emam. The thresholds and attack probabilities come from the guidelines of the Information and Privacy Commissioner of Ontario (IPC).
- SPHN: The questions and weights come from the template of the Swiss Personalized Health Network (SPHN). The thresholds and attack probabilities are choices of REA.

The names only refer to the sources. The results are not official results of these frameworks. Together, the scenarios and configurations lead to four primary experiments:

| Scenario | Configuration | Overall risk threshold | Attack probability | Risk limit | Class size |
| --- | --- | --- | --- | --- | --- |
| Trusted Institute | El Emam | 9% | 15% | 60% (average risk) | 3 |
| Trusted Institute | SPHN | 7.5% | 30% | 25% (average risk) | 3 |
| Open Data Release | El Emam | 9% | 100% | 9% (maximum risk) | 12 |
| Open Data Release | SPHN | 7.5% | 100% | 7.5% (maximum risk) | 14 |

REA calculates the risk limit $R_{\text{anon}}$ from the overall risk threshold $T$ and the attack probability $P_{\text{attack}}$:

```math
R_{\text{anon}} = \min\left(1, \frac{T}{P_{\text{attack}}}\right)
```

Records with the same age, sex and date of diagnosis form an equivalence class. In the risk model, each record of a class with $n$ records has the re-identification risk $1/n$. Two measures describe the risk of a dataset:

- The average risk is the mean risk of all records. A low average can hide single records with a high risk.
- The maximum risk is the risk of the records in the smallest class.

For the Open Data Release, REA limits the maximum risk, so that the limit applies to every record. The minimum class size $k$ follows from this limit:

```math
k = \left\lceil \frac{1}{R_{\text{anon}}} \right\rceil
```

For the Trusted Institute, REA limits the average risk and also requires a fixed class size of 3. This class size is an additional safeguard and does not follow from the limit.

REA states what the anonymization has to achieve, but not how. Some settings therefore do not come from REA:

| Setting | Origin |
| --- | --- |
| Classification of the attributes | REA |
| Overall risk threshold and attack probability | REA |
| Average or maximum risk, and its limit | REA |
| Minimum class size | REA |
| Generalization levels | Chosen for this example |
| Suppression limit of 10% | Chosen for this example |
| Measure of the information loss | Chosen for this example |
| Search algorithm of ARX | Chosen for this example |

[`configurations/README.md`](configurations/README.md) explains how the requirements were derived. The results are in the report and, in short form, in [`results/summary.csv`](results/summary.csv).

## Implementation

### Complete workflow

Solid arrows show the order of the steps, and dotted arrows show the exchanged files.

```mermaid
%%{init: {"flowchart": {"rankSpacing": 25, "nodeSpacing": 30, "padding": 8}}}%%
flowchart TD
    rea["REA assessment results"] -. "manual transfer" .-> configurations[/"Configuration files"/]
    start["run_all.sh"] --> dependencies["Dependency preparation"]
    dependencies --> validation["Input validation"]
    validation --> primary["LeossAnonymization.java"]
    configurations -.-> primary & supplementary & analysis
    primary --> supplementary["SupplementaryAnalysis.java"]
    primary -.-> releases[/"Anonymized datasets"/]
    primary & supplementary -.-> results[/"Aggregate Java results"/]
    supplementary --> analysis["run_analysis.R"]
    releases & results -.-> analysis
    analysis --> calculations["Independent R calculations"]
    calculations --> utility["Statistical utility evaluation"]
    utility --> figures["Figures and tables"]
    figures --> publication["Publication materials"]
    publication --> report["HTML report"]
```

The manual transfer is the only connection to REA. The boxes below `run_analysis.R` are parts of this script. Both Java programs and R also read the input dataset. R calculates the risks from the records and does not use ARX.

### Input data and configurations

| File | Content |
| --- | --- |
| [`data/README.md`](data/README.md) | Format and origin of the input dataset |
| [`attributes.csv`](configurations/attributes.csv) | Classification of the attributes and names of their hierarchies |
| [`assessments.csv`](configurations/assessments.csv) | Results of the assessments in REA, such as the overall risk thresholds and the attack probabilities |
| [`requirements.csv`](configurations/requirements.csv) | Requirements of the four primary experiments, such as the risk limits and the class sizes |
| [`sensitivity.csv`](configurations/sensitivity.csv) | Requirements of the additional experiments |

The values were transferred from REA by hand. `Requirement.readAll()` in Java and `read_requirements()` in R therefore check them with the equations above. R also compares `requirements.csv` with `assessments.csv`. The programs cannot detect an assessment result that was recorded incorrectly.

The insurance number is a direct identifier and is removed. Age, sex and date of diagnosis are quasi-identifiers and are generalized. All other attributes, including the sensitive ones, are released unchanged.

### Execution scripts

| Script | Responsibility |
| --- | --- |
| [`run_all.sh`](run_all.sh) | Runs the complete analysis |
| [`run.sh`](run.sh) | Creates only the four anonymized datasets and their summary |
| [`common.sh`](common.sh) | Contains the settings and functions that both scripts share. It is not started directly. |

`run_all.sh` has eight steps and stops at the first error:

| Step | Title in the output | Task |
| --- | --- | --- |
| 1 | Checking the dependencies | Checks Java, R and Pandoc, installs the R packages, downloads ARX and compiles the Java programs |
| 2 | Validating the input dataset | Compares the checksum of the dataset with [`LEOSS_dataset_v3.csv.sha256`](data/LEOSS_dataset_v3.csv.sha256) |
| 3 | Running the four ARX configurations | Starts `LeossAnonymization` |
| 4 | Evaluating all transformations and other requirements | Starts `SupplementaryAnalysis` |
| 5 | Verifying the privacy risks in R | Starts [`run_analysis.R`](analysis/run_analysis.R), which also executes the steps 6 to 8 |
| 6 | Estimating the statistical utility | Estimates the logistic regressions |
| 7 | Creating the figures and tables | Exports the figures, the tables and the publication materials |
| 8 | Rendering the HTML report | Creates `output/report.html` |

`run.sh` also accepts another dataset with the same columns and then shows a note. `run_all.sh` only accepts the dataset version of the reference results.

<details>
<summary>Functions in common.sh</summary>

| Function | Task |
| --- | --- |
| `check_java()` | Checks that the compiler `javac` is available in version 17 or later |
| `prepare_arx()` | Downloads ARX in the first run and verifies its checksum in every run |
| `compile_programs()` | Compiles the Java files of this example with `javac` |
| `run_program()` | Starts a compiled program with `java` |
| `input_path()` | Determines the path of the input file |
| `check_input_exists()` | Stops if the input file does not exist |
| `sha256()` | Calculates a checksum on macOS or Linux |

</details>

The downloaded JAR file contains the external library ARX, which is already compiled. `javac` only compiles the Java files of this example into the folder `build`. `java` then executes these classes together with ARX. `Rscript` starts the R analysis as a separate program.

### Java implementation

| File | Responsibility |
| --- | --- |
| [`Attribute.java`](src/main/java/Attribute.java) | Reads the attribute definitions and checks their roles in ARX |
| [`Table.java`](src/main/java/Table.java) | Reads and writes tabular data in CSV files |
| [`Requirement.java`](src/main/java/Requirement.java) | Reads the anonymization requirements and checks them with the rules of REA |
| [`Hierarchies.java`](src/main/java/Hierarchies.java) | Defines the generalization levels |
| [`LeossAnonymization.java`](src/main/java/LeossAnonymization.java) | Creates the releases of the four primary experiments |
| [`ReleaseCheck.java`](src/main/java/ReleaseCheck.java) | Calculates the risks of a release without ARX and compares them with the requirement |
| [`SupplementaryAnalysis.java`](src/main/java/SupplementaryAnalysis.java) | Evaluates all transformations and the additional requirements |

A release is an anonymized version of the dataset. `LeossAnonymization` creates one release for each requirement:

1. `clearOutput()` deletes the results of the last run.
2. `Requirement.readAll()` and `Attribute.readAll()` read the configuration files, and `Table.read()` reads the dataset.
3. `prepare()` checks the columns and leaves out the identifying and excluded attributes.
4. `release()` executes the following steps for each requirement:
   - `toArxData()` prepares the records for ARX, and `buildHierarchy()` creates the generalization hierarchies.
   - `configure()` translates the requirement into privacy models of ARX and sets the other settings.
   - `ARXAnonymizer.anonymize()` searches for the best transformation.
   - `withoutSuppressedRecords()` leaves out the suppressed records, and `Table.write()` writes the release.
   - `ReleaseCheck.of()` verifies the written file. A release that does not meet its requirement is deleted, and the program ends with an error.
5. `writeResults()` writes `summary.csv`.

`configure()` uses two privacy models of ARX:

| Privacy model | Meaning | Used for |
| --- | --- | --- |
| `KAnonymity` | Every class has at least $k$ records, so that the maximum risk is at most $1/k$ | All four experiments |
| `AverageReidentificationRisk` | The average risk is not above the risk limit | Trusted Institute |

The other settings are the same in all experiments:

| Setting | Value | Meaning |
| --- | --- | --- |
| Algorithm | `OPTIMAL` | Finds the transformation with the lowest information loss that meets the requirement |
| Suppression limit | `0.1` | ARX can suppress at most 10% of the records |
| Information loss | `createLossMetric()` with the factor `0.5` | Measures the lost detail. Generalization and suppression have the same weight. |
| Aggregation | `GEOMETRIC_MEAN` | Combines the losses of the three quasi-identifiers |

### Generalization hierarchies

A hierarchy assigns broader groups to a value. [`Hierarchies.java`](src/main/java/Hierarchies.java) defines the groups. It is a utility class of the two Java programs and is not executed on its own. A fictional example:

| Level | Age | Sex | Date of diagnosis |
| --- | --- | --- | --- |
| 0 | `47` | `Male` | `17.4.2020` |
| 1 | `45-49` | `*` | `2020-04` |
| 2 | `40-49` | – | `2020-Q2` |
| 3 | `40-59` | – | `2020-H1` |
| 4 | `40-79` | – | `2020` |
| 5 | `*` | – | `*` |

Level 0 is the original value, and higher levels are broader groups. An asterisk means that the value is completely generalized. A dash means that the level does not exist.

`toArxData()` calls `buildHierarchy()` for each quasi-identifier. This method collects the distinct values in the dataset. `Hierarchies.generalize()` returns each value on all levels and uses `generalizeAge()` or `generalizeDate()` for this purpose. `Hierarchy.create()` of ARX combines the results into a hierarchy.

ARX uses global recoding: all values of an attribute get the same level. Suppression is a different operation that removes complete records.

A transformation is a combination of one level for each quasi-identifier. The 6 age levels, 2 sex levels and 6 date levels lead to 6 × 2 × 6 = 72 possible transformations. They are the search space of all experiments. Some examples, with the levels of age, sex and date of diagnosis in this order:

| Transformation | Age | Sex | Date of diagnosis |
| --- | --- | --- | --- |
| `[0, 0, 0]` | Exact | Exact | Day |
| `[1, 0, 1]` | 5 years | Exact | Month |
| `[2, 0, 2]` | 10 years | Exact | Quarter |
| `[3, 1, 2]` | 20 years | Removed | Quarter |

### Supplementary analysis

The two Java programs have different purposes:

| Aspect | [`LeossAnonymization.java`](src/main/java/LeossAnonymization.java) | [`SupplementaryAnalysis.java`](src/main/java/SupplementaryAnalysis.java) |
| --- | --- | --- |
| Purpose | Creates the releases | Examines the alternatives |
| Requirements | 4 primary requirements | The same 4 and 39 additional requirements |
| Transformations | Optimal search of ARX | Optimal search of ARX and separate evaluation of all 72 transformations |
| Use of `ReleaseCheck` | Checks each written release | Checks the result of each evaluation |
| Patient-level output | Four anonymized datasets | None |
| Aggregate output | `summary.csv` | `runs.csv`, `candidates.csv` and `settings.csv` |

The optimal search finds the best transformation, but it skips transformations that cannot be better. In the primary experiments, it checked 17 or 27 of the 72 transformations. The supplementary analysis evaluates all of them, so that the selected transformation can be compared with its alternatives.

The following results for the Open Data Release with El Emam show why this is useful. The requirement is a class size of 12:

| Transformation | Suppressed records | Maximum risk | Information loss | Result |
| --- | --- | --- | --- | --- |
| `[1, 0, 1]` | 1,578 required | – | – | Not feasible, because more than 10% of the records |
| `[2, 0, 1]` | 588 | 8.33% | 0.104 | Feasible |
| `[3, 0, 1]` | 154 | 8.33% | 0.095 | Selected |
| `[3, 0, 2]` | 36 | 7.69% | 0.120 | Feasible |

More detailed values lead to smaller classes and more suppression. Broader values need less suppression, but lose more detail. ARX selects the feasible transformation with the lowest information loss, not the one with the lowest risk.

```mermaid
%%{init: {"flowchart": {"rankSpacing": 25, "nodeSpacing": 30, "padding": 8, "wrappingWidth": 320}}}%%
flowchart TD
    main["SupplementaryAnalysis.main()"] --> run["run()"]
    run --> primary["Read the primary requirements"]
    primary --> sensitivity["Read the sensitivity requirements"]
    sensitivity --> combinations["Generate the 72 combinations of levels"]
    combinations --> analyze["analyze() for each of the 43 requirements"]
    analyze --> search["ARX optimal search"]
    search --> evaluate["evaluate() for each of the 72 combinations"]
    evaluate --> apply["apply()"]
    apply --> arx["ARX anonymization"]
    arx --> check["ReleaseCheck"]
    check -. "no release: once more without the 10% limit" .-> apply
    check --> compare["Compare the selected transformation"]
    compare --> result["RunResult"]
    result --> write["Write the aggregate CSV results"]
```

Several requirements can be analyzed at the same time. For each requirement, the search comes first. The 72 evaluations follow one after the other.

| Method or record | Responsibility |
| --- | --- |
| `analyze()` | Handles one requirement: one optimal search and all 72 evaluations |
| `evaluate()` | Handles one transformation: calls `apply()` and checks the result |
| `apply()` | Executes ARX once with fixed levels |
| `check()` | Calculates the risks with `ReleaseCheck.of()`, without ARX |
| `selectedLevels()` | Checks that the search and the evaluation of the selected transformation agree |
| `Run` | The input of one experiment: its name and its requirement |
| `Candidate` | The result for one transformation: levels, suppression, risks and information loss |
| `RunResult` | The results of one experiment: one row of `runs.csv` and 72 rows of `candidates.csv` |

`apply()` sets the minimum and the maximum level of each quasi-identifier to the same value. Only one transformation is then possible, and ARX has to use it.

If a transformation is not feasible with the suppression limit of 10%, `evaluate()` executes ARX once more with a limit of 100%. This shows how many records would have to be suppressed. The transformation remains infeasible under the original requirement.

The 43 experiments, which the programs call runs, have different purposes:

| Group in `runs.csv` | Runs | Purpose |
| --- | --- | --- |
| `primary` | 4 | Repeats the requirements of REA |
| `maximum_risk` | 12 | Changes the limit for the maximum risk from 100% to 1% |
| `average_risk` | 12 | Changes the limit for the average risk from 60% to 1%, with a class size of 3 |
| `class_size` | 12 | Changes the class size from 2 to 20, with limits of 60% and 25% for the average risk |
| `single_criterion` | 3 | Uses only the class size or only a limit for the average risk |

These numbers must be distinguished:

| Quantity | Number | Explanation |
| --- | --- | --- |
| Runs | 43 | 4 primary, 36 sensitivity and 3 single-criterion runs |
| Evaluations | 3,096 | 43 runs with 72 transformations each; 2,484 of them are feasible |
| Executions of ARX in this program | 3,751 | 43 searches, 3,096 evaluations and 612 repetitions with a limit of 100% |
| Different requirements | 36 | Some runs repeat a requirement of another group |
| Different releases | 381 | Different evaluations can lead to the same records |

The evaluations use the same dataset. They are not independent datasets or independent statistical observations.

### R implementation

[`run_analysis.R`](analysis/run_analysis.R) coordinates the R analysis. It has two modes:

1. With the input dataset, `calculate_results()` verifies the privacy requirements, evaluates the statistical utility and writes the aggregate results. `run_all.sh` uses this mode after the Java programs.
2. Without the input dataset, `check_existing_results()` checks that the existing results belong to the current files. It compares the checksums of the configurations, the Java files, ARX, `functions.R`, `run_analysis.R` and the results. Changes to the other R files and to the report do not make the results invalid.

Both modes then create the figures and tables, prepare the publication materials and render the HTML report.

`run_analysis.R` loads `packages.R`, `functions.R`, `figures.R`, `tables.R` and `publication.R` with `source()`. `report.Rmd` loads `functions.R`, `figures.R`, `tables.R` and `findings.R`. In the following diagram, solid arrows show what a file loads, and dotted arrows lead to the outputs.

```mermaid
%%{init: {"flowchart": {"rankSpacing": 70, "nodeSpacing": 18, "padding": 8}}}%%
flowchart LR
    run["run_analysis.R"] --> packages["packages.R"] & functions["functions.R"] & figures["figures.R"] & tables["tables.R"] & publication["publication.R"]
    report["report.Rmd"] --> functions & figures & tables & findings["findings.R"]
    run == "render()" ==> report
    packages -.-> library[/"analysis/renv"/]
    functions -.-> results[/"output/results"/]
    figures -.-> figurefiles[/"output/figures"/]
    tables -.-> tablefiles[/"output/tables"/]
    publication -.-> tablefiles & publicationfiles[/"output/publication"/]
    report -.-> html[/"output/report.html"/]
```

`source()` only makes the functions of a file available. The functions create outputs when `run_analysis.R` calls them. The only exception is `packages.R`, which checks and installs the packages as soon as it is loaded.

| Source file | Main functions | Responsibility | Generated output |
| --- | --- | --- | --- |
| [`packages.R`](analysis/packages.R) | `install_packages()`, `find_pandoc()` | Checks R and Pandoc and prepares the package versions of `renv.lock` | R packages in `analysis/renv`. Your R installation is not changed. |
| [`run_analysis.R`](analysis/run_analysis.R) | `main()`, `calculate_results()`, `create_report()`, `print_summary()` | Coordinates the analysis and calls the functions of the other files | `create_report()`: `output/report.html`. The functions below write the other outputs. |
| [`functions.R`](analysis/functions.R) | See the groups of functions below this table | Contains the verification and the statistical calculations | `write_result()`: CSV files in `output/results`; `write_session_info()`: `output/sessionInfo.txt` |
| [`figures.R`](analysis/figures.R) | `create_figures()`, `combined_figure()`, `save_figures()` | Creates and exports the figures | `save_figures()`: PDF, SVG, PNG and TIFF files in `output/figures` |
| [`tables.R`](analysis/tables.R) | `create_tables()`, `combined_table()`, `save_tables()` | Creates and exports the tables | `save_tables()`: CSV files in `output/tables` |
| [`publication.R`](analysis/publication.R) | `save_word_tables()`, `save_publication()`, `write_word()` | Creates the Word documents and the publication materials | `output/tables/tables.docx` and `output/publication` |
| [`findings.R`](analysis/findings.R) | Functions such as `describe_optimum()` and `describe_class_sizes()` | Interprets the results in sentences that change with the results | No separate file. The sentences are part of the report. |
| [`report.Rmd`](analysis/report.Rmd) | `show_figure()`, `show_table()` | Combines the methods, results and interpretations | `output/report.html`, rendered by `create_report()` |
| [`references.bib`](analysis/references.bib) | – | Contains the scientific references of the report | – |
| [`renv.lock`](analysis/renv.lock) | – | Records the required versions of the R packages | – |

<details>
<summary>Groups of functions in functions.R</summary>

| Group | Functions |
| --- | --- |
| Input and result files | `read_records()`, `read_result()`, `read_all_results()`, `write_result()` |
| Attributes and requirements of REA | `read_attributes()`, `read_assessments()`, `read_requirements()` |
| Generalization | `generalize()`, `classes_after_generalization()` |
| Equivalence classes and risks | `class_keys()`, `class_sizes()`, `summarize_classes()`, `class_size_distribution()` |
| Suppression and information loss | `suppress_classes()`, `value_loss()`, `evaluate_classes()` |
| Verification of the releases | `verify_release()`, `summarize_experiments()`, `compare_with_reference()` |
| Verification of all evaluations | `evaluate_combinations()`, `verify_candidates()`, `compare_with_arx()` |
| Verification of the optimal transformation | `optimal_rows()`, `verify_selection()` |
| Sensitivity to the hierarchies | `select_with_complete_hierarchies()` |
| Runs and privacy criteria | `summarize_runs()`, `compare_criteria()`, `count_runs()` |
| Logistic regression | `age_in_decades()`, `fit_regression()`, `coefficient_changes()` |
| Reproducibility | `checksums()`, `check_existing_results()`, `describe_environment()`, `write_session_info()` |

</details>

### Independent privacy verification

`calculate_results()` repeats the calculations of Java and ARX with the functions in [`functions.R`](analysis/functions.R) and writes the aggregate results. The analysis stops if a check fails.

1. `read_records()` reads the original dataset and the releases. `read_result()` reads the results of the Java programs.
2. `read_requirements()` checks the requirements that were transferred from REA.
3. `generalize()` applies the generalization levels with its own code.
4. `class_keys()` and `class_sizes()` find the equivalence classes.
5. `suppress_classes()` applies the suppression rules to these classes.
6. `summarize_classes()` and `evaluate_classes()` calculate the average and the maximum risk.
7. `value_loss()` and `evaluate_classes()` calculate the information loss from its definition.
8. `verify_release()` compares each release with the generalized original records and with the results of Java. It also checks that no record was added, changed or lost.
9. `verify_candidates()` repeats all 3,096 evaluations from the original records. `compare_with_arx()` determines the largest differences from ARX.
10. `verify_selection()` checks that no feasible transformation has a lower information loss than the selected one.
11. `select_with_complete_hierarchies()` repeats the selection with other hierarchies. They contain all ages from 0 to 120 and all days of the years in the dataset, and not only the observed values.

The risks are calculated as follows:

```math
R_{\text{avg}} = \frac{J}{N} \qquad\qquad R_{\text{max}} = \frac{1}{\min_j f_j}
```

$N$ is the number of records, $J$ is the number of equivalence classes, and $f_j$ is the number of records in class $j$.

A fictional example: 10 records form three classes with 2, 3 and 5 records. The average risk is 3/10 = 30%, and the maximum risk is 1/2 = 50%. If a class size of 3 is required, the class with 2 records is suppressed. The other two classes contain 8 records. The average risk is then 2/8 = 25%, and the maximum risk is 1/3 = 33.3%.

<details>
<summary>Calculation of the information loss</summary>

The loss of a value is the share of the other values in the hierarchy that belong to the same group. It is 0 for an exact value and 1 for a removed value. All values of a suppressed record have the loss 1. For example, if a hierarchy contains the ages from 0 to 100, the group `45-49` has the loss (5 − 1) / (101 − 1) = 0.04.

$L_a$ is the mean loss of all values of the quasi-identifier $a$. The shifted geometric mean combines the three quasi-identifiers:

```math
L = \left(\prod_{a=1}^{3} (1 + L_a)\right)^{1/3} - 1
```

The result is between 0 (no loss) and 1 (complete loss). The number 1 is added before and subtracted after the calculation, so that an attribute without loss does not make the complete result 0.

</details>

R and Java must agree with a tolerance of 10<sup>−9</sup>. A tolerance is necessary because decimal numbers have a limited precision and because ARX rounds the loss of each attribute down to ten decimals. In the reference run, all counts were equal, and the largest difference was 9.4 × 10<sup>−11</sup> for the information loss.

`compare_criteria()` is not part of `calculate_results()`. The tables and the report call it later with the saved results. It compares each requirement with the same requirement without one of its criteria. The Trusted Institute shows why this is useful, because the limits of 60% and 25% lead to the same release:

- The limit of 60% is mathematically redundant. In classes of at least 3 records, no record has a risk above 1/3. The average risk can therefore never be above 33.3%.
- The limit of 25% is not binding in this dataset. It could have an effect in another dataset, but here the average risk of all feasible releases is at most 12.1%.

In both cases, the class size determines the release. This result applies to this dataset and these settings. It does not show that the two configurations are equivalent.

The agreement between R, Java and ARX is a computational verification. It does not show that the weights of the questions, the attack probabilities or the thresholds of REA are scientifically valid.

### Statistical utility

`fit_regression()` in [`functions.R`](analysis/functions.R) estimates how age and sex are associated with a documented critical phase. This example illustrates the statistical utility of the releases.

| Element | Implementation |
| --- | --- |
| Model | Logistic regression |
| Outcome | Documented critical phase, which is the value `yes` in `Critical.phase` |
| Predictors | Age in decades and sex, with female as the reference category |
| Generalized ages | `age_in_decades()` uses the midpoint of a group, such as 47 for `45-49` |
| Estimates | Odds ratios with 95% confidence intervals |
| Diagnostic | Likelihood-ratio test of an additional quadratic term for age |

The regression uses three versions of the data:

- A: the complete original dataset
- B: the retained records of a release with their original values
- C: the same records with their released, generalized values

`coefficient_changes()` compares them and separates two effects:

| Comparison | Effect |
| --- | --- |
| A with B | Suppression |
| B with C | Generalization |
| A with C | Combined effect of the anonymization |

There are nine primary models: one for the original dataset and two (B and C) for each of the four releases. For each of them, a second model with the quadratic term is fitted. These nine additional fits only test the assumption that the logarithm of the odds changes linearly with age. They do not provide the reported odds ratios.

One simple model cannot show that other statistical analyses are preserved. The estimates are not medical findings, because the dataset is partly artificial.

### Figures and tables

The figures and tables are created in two stages. `create_figures()` and `create_tables()` calculate objects in the memory of R. `save_figures()` and `save_tables()` export these objects to files.

They only use the aggregate results that `read_all_results()` reads from `output/results` and the configuration files. They do not read patient-level records.

| Number | Purpose of the figure | Purpose of the table |
| --- | --- | --- |
| 1 | Shows the workflow from REA to the evaluation in R | Lists the requirements of the four primary experiments |
| 2 | Compares the achieved risks with the risk limits | Lists the classification and the treatment of the attributes |
| 3 | Shows the suppressed records and the information loss | Summarizes the results of the four primary experiments |
| 4 | Shows the selected generalization levels | Lists all generalization levels and where they were selected |
| 5 | Shows the risk and the information loss of all feasible transformations | Shows the risks that were calculated independently in R |
| 6 | Shows the effect of other risk limits and class sizes | Shows the effect of each privacy criterion |
| 7 | Compares the class sizes before and after the anonymization | Lists the results for other risk limits and class sizes |
| 8 | Compares the regression results before and after the anonymization | Lists the estimates of the logistic regressions |
| 9 | – | Describes the computing environment, the settings and the runtimes |

`combined_figure()` joins the Figures 2 and 3. `combined_table()` joins the main results of the Tables 3 and 4.

### Publication materials

`save_publication()` in [`publication.R`](analysis/publication.R) prepares a selection for an article. It copies the figures from `output/figures`, writes each table into a separate file and creates a document with the figure captions:

| Folder in `output/publication` | Content |
| --- | --- |
| `main/figures` | Figure 1, the combined Figures 2 and 3, and Figure 5 as PDF and TIFF |
| `main/tables` | Table 1 and the combined Tables 3 and 4 as Word and CSV |
| `supplementary/figures` | Figures 4, 6, 7 and 8 as PDF and TIFF |
| `supplementary/tables` | Tables 2 to 9 as Word and CSV |
| `captions` | Titles and legends of these figures in one Word document |

The folders `output/figures` and `output/tables` contain the individual results of the analysis. `output/publication` contains a selection for an article, in which the combined versions save space in the main manuscript. Tables 3 and 4 are also included separately, because the combined table only contains their main results.

`save_word_tables()` writes all nine tables into the document `output/tables/tables.docx`. `write_word()` creates all Word documents. It uses the program `jar` of the JDK.

The files in `output/publication` are candidates for an article. The requirements of a journal have to be checked separately.

### HTML report

`create_report()` in `run_analysis.R` renders [`report.Rmd`](analysis/report.Rmd) with `rmarkdown::render()`. The report combines descriptions of the methods, aggregate results, tables, figures, equations and the references in [`references.bib`](analysis/references.bib).

The report reads the aggregate results again and creates its tables from them. It embeds the PNG files that were exported to `output/figures` before. The functions in [`findings.R`](analysis/findings.R) write the interpretations that depend on the results, so that the text always fits the current values. The report does not use `publication.R`.

## Generated files

All outputs are written to the folder `output`:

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

The folder `output/results` contains only aggregate values. The Java programs write four files:

| Output file | Generated by | Main calculation or function | Content | Used for |
| --- | --- | --- | --- | --- |
| `summary.csv` | `LeossAnonymization` | `release()`, `summarize()` | Requirements, risks, suppression and levels of the four releases | Verification in R, `experiments.csv`, comparison with the reference results |
| `runs.csv` | `SupplementaryAnalysis` | `analyze()` | Requirement of each run and number of transformations that the search checked | Verification in R, Figures 4 and 6, Tables 6, 7 and 9, interpretations, report text |
| `candidates.csv` | `SupplementaryAnalysis` | `evaluate()` | Feasibility, suppression, risks and information loss of each evaluation | Verification in R, Figures 4 to 6, Tables 4, 6 and 7, interpretations, report text |
| `settings.csv` | `SupplementaryAnalysis` | `settings()` | Versions of Java and ARX, suppression limit and loss settings | Verification in R, Figures 5 and 6, Tables 6, 7 and 9, interpretations, report text |

R writes nine files with `write_result()`:

| Output file | Generated by | Main calculation or function | Content | Used for |
| --- | --- | --- | --- | --- |
| `verification.csv` | `run_analysis.R` | `verify_release()` | Independently calculated classes and risks of the four releases | Figures 1, 7 and 8, Table 5, interpretations, report text |
| `comparison.csv` | `run_analysis.R` | `compare_with_arx()` | Largest difference between R and ARX for each measure | Report text |
| `original.csv` | `run_analysis.R` | `summarize_classes()` | Classes and risks of the original dataset | Figures 1, 3 and 6, Tables 5 and 7, report text |
| `class_sizes.csv` | `run_analysis.R` | `class_size_distribution()` | Number of classes and records for each class size | Figure 7 |
| `experiments.csv` | `run_analysis.R` | `summarize_experiments()` | Requirements, verified results and runtimes of the four primary experiments | Figures 2 to 8, Tables 3 to 6, 8 and 9, interpretations, report text |
| `hierarchies.csv` | `run_analysis.R` | Selection with complete hierarchies | Best transformation of each primary experiment with these hierarchies | Interpretations |
| `regression.csv` | `run_analysis.R` | `fit_regression()` | Estimates of the logistic regressions | Figure 8, Table 8, interpretations, report text |
| `environment.csv` | `run_analysis.R` | `describe_environment()` | Versions, checksums of ARX and the dataset, and Git commit | Table 9, interpretations |
| `checksums.csv` | `run_analysis.R` | `checksums()` | Checksums of the dataset, programs, releases and results | Check of existing results |

Interpretations are the sentences that `findings.R` writes for the report. Report text means that `report.Rmd` uses the values directly.

Three kinds of results must not be confused:

- [`results/summary.csv`](results/summary.csv) is part of the repository and contains the reference results of the four primary experiments. `output/results/summary.csv` is created in each run and compared with it.
- `output/results` contains the aggregate results of the last run on your computer.
- `output/releases` contains patient-level records and must stay private.

## Reproducibility

The scripts check the dataset and ARX with checksums and install fixed versions of the R packages. They compare the main results with [`results/summary.csv`](results/summary.csv). The same dataset version leads to the same results. Only the runtimes and the date of the report change. On another operating system, the last decimals of some values and the font of the figures can also differ. Without the dataset, the programs and the reference results can be read, but the results cannot be reproduced.

## Limitations

- The input is one modified and partly artificial dataset. The results do not apply to the original LEOSS Public Use File or to other datasets.
- The risk model assumes that each person has one record and that an attacker knows all three quasi-identifiers. It does not cover other knowledge of an attacker.
- The requirements only limit the risk of re-identification. The sensitive attributes are not protected against attribute disclosure.
- Other generalization levels, suppression limits or loss metrics can lead to other releases.
- The example shows how requirements of REA can be applied and verified. It does not validate the methods of REA.

The report contains a complete discussion of the limitations.

## References

- LEOSS Public Use File: Jakob CEM et al. Zenodo; 2020. [doi:10.5281/zenodo.4059716](https://doi.org/10.5281/zenodo.4059716)
- ARX: Prasser F et al. Softw Pract Exp. 2020;50(7):1277–1304. [doi:10.1002/spe.2812](https://doi.org/10.1002/spe.2812)
- El Emam K. [De-identifying health data for secondary use](https://www.ehealthinformation.ca/web/default/files/wp-files/2008-A-framework.pdf). 2008.
- IPC. [De-identification Guidelines for Structured Data](https://www.ipc.on.ca/en/media/5946/download). 2025.
- SPHN. [Risk assessment template](https://sphn.ch/wp-content/uploads/2025/08/Template-risk-assessment-v2.1.2.xlsx). Version 2.1.2. 2025.

The report contains the complete references.
