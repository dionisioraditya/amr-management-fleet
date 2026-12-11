#!/usr/bin/env bash
set -e

mkdir -p \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    storage/app/public \
    storage/database \
    bootstrap/cache \
    database

if [ "${APP_DOCKER_MODE:-app}" = "dev" ]; then
    if [ ! -f vendor/autoload.php ]; then
        echo "[entrypoint] Installing Composer dependencies..."
        composer install --no-interaction --prefer-dist
    fi

    if [ ! -d node_modules ] || [ -z "$(ls -A node_modules 2>/dev/null)" ]; then
        echo "[entrypoint] Installing Node dependencies..."
        npm install
    fi
fi

if [ ! -f .env ]; then
    echo "[entrypoint] Creating .env from .env.example..."
    cp .env.example .env
fi

if [ -z "${APP_KEY:-}" ] && grep -qE '^APP_KEY=$' .env; then
    echo "[entrypoint] Generating application key..."
    php artisan key:generate --force
fi

SQLITE_PATH="${DB_DATABASE:-/var/www/html/database/database.sqlite}"
mkdir -p "$(dirname "$SQLITE_PATH")"

if grep -qE '^#?\s*DB_DATABASE=' .env; then
    sed -i -E "s|^#?\s*DB_DATABASE=.*|DB_DATABASE=${SQLITE_PATH}|" .env
else
    echo "DB_DATABASE=${SQLITE_PATH}" >> .env
fi

DB_FRESH=false
if [ ! -s "$SQLITE_PATH" ]; then
    DB_FRESH=true
    touch "$SQLITE_PATH"
fi

php artisan storage:link --force >/dev/null 2>&1 || true

echo "[entrypoint] Running database migrations..."
php artisan migrate --force

if [ "$DB_FRESH" = "true" ] && [ "${SEED_ON_EMPTY:-true}" = "true" ]; then
    echo "[entrypoint] Seeding fresh SQLite database..."
    php artisan db:seed --force
fi

exec "$@"
