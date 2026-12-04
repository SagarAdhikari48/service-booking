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

# Inspect what is created in database 
docker exec -it booking_db psql -U postgres -d booking_db