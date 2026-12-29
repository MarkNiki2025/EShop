for service in gateway orders inventory payments notifications monitoring; do
  psql \
    --username "$POSTGRES_USER" \
    --dbname postgres \
    --set ON_ERROR_STOP=1 \
    --set service="$service" \
    --set password="$SERVICES_DB_PASSWORD" <<'SQL'
CREATE ROLE :"service" LOGIN CREATEDB PASSWORD :'password';
CREATE DATABASE :"service" OWNER :"service";
REVOKE CONNECT ON DATABASE :"service" FROM PUBLIC;
SQL
done
