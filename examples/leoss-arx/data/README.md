# Input Data

The example reads the file `LEOSS_dataset_v3.csv`. Place it in this folder or pass its path to `run.sh`. Git ignores all data files in this folder. Never commit patient-level data.

## Source

The file was derived from the LEOSS Public Use File for the REA publication. The insurance numbers and the exact dates of diagnosis are artificial.

The official Public Use File is available on [Zenodo](https://doi.org/10.5281/zenodo.4059716) under the license CC BY 4.0. It cannot replace the input of this example: it contains age groups instead of exact ages, the month and year instead of the exact date, and no insurance number.

The derived file is not included in this repository. Please ask the authors of REA for access.

## Format

| Property | Value |
| --- | --- |
| Records | 10,020, one per person |
| Columns | 16, with the names and the order in [`attributes.csv`](../configurations/attributes.csv) |
| Format | CSV with a header line, semicolon as delimiter, no quotation marks |
| Encoding | UTF-8 |
| Age | Whole years, such as `45` |
| Date of diagnosis | Day, month and year without leading zeros, such as `7.4.2020` |
| SHA-256 | `70b05142a5e8acce573943adc2fe55f87aae4d696dfe799f1b1120165843fcb4` |

The clinical columns also contain the values `n/a` (the patient did not have this phase), `None` or `none`, and `unknown/missing`. The example keeps them as normal categories.
