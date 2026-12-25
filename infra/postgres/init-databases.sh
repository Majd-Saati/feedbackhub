#!/bin/sh
# Runs once, when the PostgreSQL volume is first created.
# Creates one database and one owner each for the application and Keycloak.
set -e

create_database() {
  psql -v ON_ERROR_STOP=1 -v db="$1" -v role="$2" -v password="$3" \
    --username "$POSTGRES_USER" --dbname postgres <<'SQL'
CREATE ROLE :"role" LOGIN PASSWORD :'password';
CREATE DATABASE :"db" OWNER :"role";
REVOKE CONNECT ON DATABASE :"db" FROM PUBLIC;
SQL
}

create_database "$APP_DB_NAME" "$APP_DB_USER" "$APP_DB_PASSWORD"
create_database "$KEYCLOAK_DB_NAME" "$KEYCLOAK_DB_USER" "$KEYCLOAK_DB_PASSWORD"
