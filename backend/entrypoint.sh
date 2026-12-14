#!/bin/sh
# Runs every time the backend container starts.
set -e  # stop immediately if any command fails

echo "==> Applying database migrations"
alembic upgrade head

echo "==> Seeding demo data (safe to run repeatedly)"
python -m app.scripts.seed

echo "==> Starting API on port ${PORT:-8000}"
# exec: uvicorn replaces this shell, so it receives Docker's stop signal directly
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" --workers "${WEB_CONCURRENCY:-2}"