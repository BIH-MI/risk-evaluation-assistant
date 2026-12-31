# REA Frontend

The frontend is a React application. It provides the user interface of REA and processes CSV files in the browser.

The [root README](../README.md) explains how to run the complete application with Docker.

## Prerequisites

- Node.js 18 or later with npm
- A running backend and Keycloak, see the [backend README](../backend/README.md)

## Local Development

```bash
npm ci
npm start
```

The application runs at `http://localhost:3000`. This port must be free, because the backend and Keycloak only accept this address.

`npm ci` installs the exact versions from `package-lock.json`. Use `npm install` only to change dependencies.

## Production Build

```bash
npm run build
```

The result is stored in the folder `build`. It contains the addresses of the backend and Keycloak. Docker Compose passes them to the build. If you build without Docker, set the `REACT_APP_` variables of `.env.development` in your environment first.

## Configuration

- `.env.development`: addresses for `npm start`
- `.env.production`: settings for production builds
- `../docker-compose.yml`: addresses for Docker builds
