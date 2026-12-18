# Start app
```bash
uvicorn app.main:app --reload  

## Alembic Init Migration

Initialize Alembic in your project:

#wßhere venv activated inside backend folder
alembic init alembic

# run migration
alembic revision --autogenerate -m ```[migrations Names]

# apply migration to database
alembic upgrade head

# Inspect what is created in database  Open SQL shell inside docker container
docker exec -it booking_db psql -U postgres -d booking_db

# Update role from database of container booking_db
docker exec -it booking_db psql -U postgres -d booking_db -c "UPDATE users SET role='ADMIN' WHERE email='sagar@test.com';"

# Start Redis
docker compose up -d redis
docker compose ps          # booking_db and booking_redis both Up

# live view of every Redis command:
docker exec -it booking_redis redis-cli MONITOR

# Run seed script also see the emails setting in the config
python -m app.scripts.seed

# Want the full sample data? This optional reset gives you a clean database:
alembic downgrade base && alembic upgrade head && python -m app.scripts.seed

# Run the tests 
python -m pytest

# Run the app using docker compose
docker compose up --build  