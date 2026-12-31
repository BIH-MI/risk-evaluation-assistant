FROM maven:3.8.4-eclipse-temurin-17 AS build

# Additional options for Maven, such as proxy settings; empty by default
ARG MAVEN_OPTS

WORKDIR /app
    
# The dependencies are only downloaded again if this file changes
COPY pom.xml .

RUN mvn ${MAVEN_OPTS} dependency:go-offline
    
COPY src ./src

RUN mvn ${MAVEN_OPTS} clean package

# The final image only needs a Java runtime
FROM eclipse-temurin:17-jre-noble

WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]