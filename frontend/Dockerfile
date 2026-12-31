FROM node:18-alpine AS build

WORKDIR /app

# Install exactly the versions of package-lock.json
COPY package*.json ./
RUN npm ci

COPY . .

# The build writes these values into the JavaScript files
ARG REACT_APP_OIDC_AUTHORITY
ARG REACT_APP_OIDC_CLIENT_ID
ARG REACT_APP_OIDC_REDIRECT_URI
ARG REACT_APP_OIDC_POST_LOGOUT_REDIRECT_URI
ARG REACT_APP_API_URL
ARG REACT_APP_REA_COMMIT

ENV REACT_APP_OIDC_AUTHORITY=$REACT_APP_OIDC_AUTHORITY
ENV REACT_APP_OIDC_CLIENT_ID=$REACT_APP_OIDC_CLIENT_ID
ENV REACT_APP_OIDC_REDIRECT_URI=$REACT_APP_OIDC_REDIRECT_URI
ENV REACT_APP_OIDC_POST_LOGOUT_REDIRECT_URI=$REACT_APP_OIDC_POST_LOGOUT_REDIRECT_URI
ENV REACT_APP_API_URL=$REACT_APP_API_URL

# Shows the settings in the build log
RUN echo "Building with:" && \
    echo $REACT_APP_OIDC_AUTHORITY && \
    echo $REACT_APP_OIDC_CLIENT_ID && \
    echo $REACT_APP_OIDC_REDIRECT_URI && \
    echo $REACT_APP_OIDC_POST_LOGOUT_REDIRECT_URI

RUN npm run build

# The final image only contains Nginx and the built files
FROM nginx:1.25-alpine

COPY --from=build /app/build /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]