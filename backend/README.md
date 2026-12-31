# REA Backend

The backend is a Spring Boot application. It provides the REST API of REA, calculates the risk results and stores the data in PostgreSQL.

The [root README](../README.md) explains how to run the complete application with Docker.

## Prerequisites

- JDK 17 or later
- PostgreSQL and Keycloak, which you can start with Docker

You do not need to install Maven. The included wrapper `mvnw` (`mvnw.cmd` on Windows) downloads the required version.

## Local Execution

Start PostgreSQL and Keycloak from the root folder of the repository:

```bash
docker compose --env-file .env.local up -d postgres keycloak
```

Then start the backend from this folder:

```bash
./mvnw spring-boot:run
```

The backend runs at `http://localhost:8080` and uses the Spring profile `local`. If the backend container is running, stop it first, because it uses the same port.

**Warning:** The local profile deletes all data in the database `riskdb` whenever the backend starts or stops (`spring.jpa.hibernate.ddl-auto=create-drop`). The local Docker setup uses the same database.

## Compilation and Packaging

```bash
./mvnw compile
./mvnw clean package
```

The second command creates the JAR file in the folder `target`.

## API Documentation

While the backend is running, the OpenAPI definition is available at `http://localhost:8080/v3/api-docs`.

## Configuration

- `src/main/resources/application.properties`: general settings
- `src/main/resources/application-local.properties`: settings of the local profile
- `src/main/resources/data/`: included risk configurations
- `../docker-compose.yml` and the environment files in the root folder: settings for Docker
