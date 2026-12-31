# Input data

The analysis needs the file `LEOSS_dataset_v3.csv` in this folder or at another place on your computer. Git ignores all data files in this folder. Never commit patient-level data.

## Format

| Property | Value |
| --- | --- |
| Size | 10,020 records, one per person, and 16 columns |
| Format | CSV with a header line, without quotation marks |
| Delimiter | Semicolon |
| Encoding and line endings | UTF-8, CRLF |
| Dates | Day, month and year without leading zeros, such as `7.4.2020` |
| Missing values | No empty cells. `n/a` means that the patient did not have this phase. `unknown/missing` means that the value is not known. The analysis keeps both as normal categories. |

The columns must have these names and this order:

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

## Check the file

`run_all.sh` compares the file with the checksum in `LEOSS_dataset_v3.csv.sha256`. You can also check a file in this folder yourself, on macOS with the first and on Linux with the second command:

```bash
shasum -a 256 -c LEOSS_dataset_v3.csv.sha256
```

```bash
sha256sum -c LEOSS_dataset_v3.csv.sha256
```

## Origin

The dataset is a modified version of the LEOSS Public Use File, but not the official file. The original is available on [Zenodo](https://doi.org/10.5281/zenodo.4059716) under the license CC BY 4.0. It cannot replace the input of this example:

| | Public Use File on Zenodo | Dataset of this example |
| --- | --- | --- |
| Records | 2,145 | 10,020 |
| Age | Five age groups | Age in years |
| Date of diagnosis | Month and year | Day, month and year. The exact dates are artificial. |
| Insurance number | Not included | Artificial numbers |

It is not documented which version of the Public Use File was used and how the additional records, ages, dates and insurance numbers were created. The license of the original file does not automatically apply to the modified dataset. No separate terms for the use and distribution of the modified dataset are documented.
