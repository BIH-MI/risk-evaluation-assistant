# Risk Evaluation Assistant (REA)

REA is an open-source web application that supports decisions about risk-based anonymization. It helps data custodians to assess a planned data sharing and to find suitable anonymization requirements.

REA does not anonymize data. Its results do not guarantee anonymity, legal compliance or a safe release. Always verify the anonymized data with suitable tools before you share it.

## Main Functionality

- Import the structure of a dataset from CSV files. The files are processed locally in the browser. REA stores column names, data types, measurement scales and summary statistics, but no individual records.
- Rate the attributes to identify quasi-identifiers and sensitive attributes.
- Assess the context of the data sharing with questionnaires on impact, controls and likelihood.
- Estimate the probability of an attack. For public and semi-public releases, REA assumes a probability of 100%.
- Recommend anonymization requirements: a threshold for the average or maximum re-identification risk and a minimum equivalence class size.
- Review the result and export the report as a PDF or Excel file.

REA includes adapted versions of the El Emam risk exposure model and the SPHN risk assessment framework. Administrators can adapt the questions, scores and thresholds.

## Demonstration Video

The video shows the main workflow of REA.

[![REA main workflow](./images/thumbnail.png)](https://www.youtube.com/watch?v=KaFIxCkTF4I)

## Architecture

REA runs in Docker containers. Nginx forwards the requests to the React frontend, the Spring Boot backend and Keycloak. Keycloak manages the sign-in and the user accounts. PostgreSQL stores the data of REA and Keycloak.

![REA architecture](./images/architecture.png)

## Installation

### Prerequisites

- Docker with Docker Compose v2
- Free ports 80, 443, 5432, 8080 and 9080

### Run REA Locally

```bash
git clone https://github.com/BIH-MI/risk-evaluation-assistant.git
cd risk-evaluation-assistant
docker compose --env-file .env.local up -d --build
```

Open `http://localhost` when all containers are running. The local setup includes example data.

Every Compose command needs the environment file. To stop REA, run:

```bash
docker compose --env-file .env.local down
```

The data of REA and Keycloak stays in the folder `pgdata`.

### Demonstration Accounts

| Role | Username | Password |
| --- | --- | --- |
| Administrator | `admin` | `admin` |
| User | `user` | `password` |

These credentials are public and intended for local use only. More demonstration accounts are defined in `keycloak/realm-config-local.json`.

Users manage their own records and can use the records that others share with them. Administrators manage all records, review data sharing activities and change the risk configurations and scoring systems.

## Production Configuration

The file `.env.prod` is a template without credentials, accounts and example data.

1. Copy `.env.prod` to `.env.prod.local`. Git ignores the copy, so it can contain your credentials.
2. Enter your own credentials and the public addresses of REA (`APP_URL`) and Keycloak (`KC_HOSTNAME`, for example `https://rea.example.org/auth`).
3. Replace the addresses in `keycloak/realm-config.json` and the server name in `nginx/conf.d/default.conf` with your own domain.
4. Copy your TLS certificate to `nginx/certs/fullchain.pem` and its private key to `nginx/certs/privkey.pem`.
5. Start REA:

   ```bash
   docker compose --env-file .env.prod.local up -d --build
   ```

6. Register the first account in REA and give it the realm role `ADMIN` in the Keycloak console (`/auth/admin`).

Users can only reset a forgotten password if you configure a mail server in the Keycloak console (Realm settings, Email).

A production installation requires an appropriate security configuration. Before others can reach it:

- Set your own credentials for the database, Keycloak and all accounts. Do not use the demonstration credentials.
- Replace all credentials that were ever published, also in earlier versions of this repository, if they are still in use.
- Configure Keycloak for production. The included Compose file starts it in development mode.
- Block external access to the ports of PostgreSQL (5432), the backend (8080) and Keycloak (9080).

Back up the PostgreSQL data and the Keycloak accounts before you update an existing installation or replace its containers.

## Example

A standalone example demonstrates how to apply REA's anonymization requirements with the ARX Java API. It uses a dataset derived from the LEOSS Public Use File. See the [LEOSS anonymization example](./examples/leoss-arx/).

## Developer Documentation

- [Frontend](./frontend/README.md)
- [Backend](./backend/README.md)

## Acknowledgments

This project uses components from [Material Dashboard React](https://github.com/creativetimofficial/material-dashboard-react), which is licensed under the MIT License. See [`third-party/material-dashboard-react_LICENSE.md`](third-party/material-dashboard-react_LICENSE.md) for the full license text.

## License

This project is licensed under the MIT License. See the full text in [LICENSE.md](./LICENSE.md).

## Citation

If you use REA in academic or scientific work, please cite the project and link to this repository.
