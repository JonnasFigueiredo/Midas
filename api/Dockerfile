# syntax=docker/dockerfile:1.6

# ---- Stage 1: build ----
FROM maven:3.9.15-eclipse-temurin-26 AS build
WORKDIR /workspace

# Cache de dependencias
COPY pom.xml .
RUN mvn -B -ntp -q dependency:go-offline

# Build
COPY src ./src
RUN mvn -B -ntp -q clean package -DskipTests

# ---- Stage 2: runtime ----
FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

RUN addgroup -S midas && adduser -S midas -G midas
USER midas

COPY --from=build /workspace/target/midas-api.jar /app/midas-api.jar

EXPOSE 8080

ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:+UseG1GC"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/midas-api.jar"]
