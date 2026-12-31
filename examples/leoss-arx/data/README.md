# Input data

The example needs the file `LEOSS_dataset_v3.csv`. Copy it into this folder or pass its path to `run_all.sh` or `run.sh`.

This example uses a modified version of the LEOSS Public Use File containing 10,020 records and 16 attributes. The input dataset is not included in this repository. Reproducing the reported results requires the same dataset version.

Git ignores all data files in this folder. Never commit patient-level data. The scripts process the file on your computer only and never change it.

## Check the file

The file `LEOSS_dataset_v3.csv.sha256` contains the checksum of the correct dataset version. `run_all.sh` compares it automatically. If the dataset is in this folder, you can also check it yourself.

On macOS:

```bash
shasum -a 256 -c LEOSS_dataset_v3.csv.sha256
```

On Linux:

```bash
sha256sum -c LEOSS_dataset_v3.csv.sha256
```

The answer `LEOSS_dataset_v3.csv: OK` means that the file is correct. Programs such as Excel can change dates and separators when they save a CSV file. Keep an unchanged copy.

## Difference from the original file

The original LEOSS Public Use File is available on [Zenodo](https://doi.org/10.5281/zenodo.4059716) under the license CC BY 4.0. It cannot replace the input of this example:

| | Original Public Use File | Dataset of this example |
| --- | --- | --- |
| Age | Age groups | Age in years |
| Date of diagnosis | Month and year | Day, month and year. The exact dates are artificial. |
| Insurance number | Not included | Artificial numbers |

The dataset of this example is therefore not the official LEOSS Public Use File, and its results do not apply to the original file.

## Format

| Property | Value |
| --- | --- |
| Size | 10,020 records, one per person, and 16 columns |
| Format | CSV with a header line, semicolons between the columns, no quotation marks |
| Encoding | UTF-8 |
| Dates | Day, month and year without leading zeros, such as `7.4.2020` |
| Missing values | There are no empty cells. `n/a` means that the patient did not have this phase. `unknown/missing` means that the value is not known. |

The analysis keeps `n/a` and `unknown/missing` as normal categories. The columns must have these names and this order:

| Column | Values |
| --- | --- |
| `Insurance.number` | Artificial number with one letter and nine digits, different for each person |
| `Age.at.diagnosis` | Whole years, such as `45` |
| `Sex` | `Female`, `Male` |
| `Date.of.Diagnosis` | Date, such as `7.4.2020` |
| `Uncomplicated.phase`, `Complicated.phase`, `Critical.phase`, `Recovery.phase` | `yes`, `no` |
| `Vasopressors.in.complicated.phase`, `Vasopressors.in.critical.phase` | Name of the vasopressor, `Other`, `None`, `n/a`, `unknown/missing` |
| `Invasive.ventilation.in.critical.phase` | `yes`, `no`, `n/a`, `unknown/missing` |
| `Superinfection.in.uncomplicated.phase`, `Superinfection.in.complicated.phase`, `Superinfection.in.critical.phase` | `bacterial`, `fungal`, `bacterial&fungal`, `none`, `n/a`, `unknown/missing` |
| `Symptoms.in.recovery.phase` | `yes`, `no`, `n/a`, `unknown/missing` |
| `Last.known.patient.status` | Status at the last contact, `unknown/missing` |
