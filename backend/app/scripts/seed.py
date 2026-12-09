"""Idempotent seed: creates an admin, a demo customer and sample services.

Run with:  python -m app.scripts.seed
"""
import logging
from decimal import Decimal

from sqlalchemy import func, select

from app.core.config import settings
from app.core.logging import setup_logging
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import Service, User, UserRole

setup_logging()
logger = logging.getLogger("app.seed")

SAMPLE_SERVICES = [
    ("Home Deep Cleaning", "Complete deep cleaning of kitchen, bathrooms and living areas.", "Cleaning", "4500.00", 240),
    ("Sofa Shampooing", "Fabric sofa cleaning with professional shampoo and vacuum.", "Cleaning", "1800.00", 90),
    ("AC Servicing", "Filter cleaning, gas pressure check and general maintenance.", "Appliance Repair", "2500.00", 60),
    ("Washing Machine Repair", "Diagnosis and repair of front and top load machines.", "Appliance Repair", "1500.00", 60),
    ("Plumbing Visit", "Leak fixing, tap and pipe repairs by a certified plumber.", "Plumbing", "1000.00", 60),
    ("Electrical Wiring Check", "Safety inspection of home wiring, switches and sockets.", "Electrical", "1200.00", 45),
    ("Haircut at Home", "Professional haircut and styling at your doorstep.", "Salon", "800.00", 45),
    ("Full Body Massage", "Relaxing 60-minute full body massage by a trained therapist.", "Wellness", "3000.00", 60),
]


def run() -> None:
    db = SessionLocal()
    try:
        if not db.scalar(select(User).where(User.email == settings.FIRST_ADMIN_EMAIL)):
            db.add(User(
                email=settings.FIRST_ADMIN_EMAIL,
                full_name="System Admin",
                hashed_password=hash_password(settings.FIRST_ADMIN_PASSWORD),
                role=UserRole.ADMIN,
            ))
            logger.info("Created admin %s", settings.FIRST_ADMIN_EMAIL)

        if not db.scalar(select(User).where(User.email == "customer@gmail.com")):
            db.add(User(
                email="customer@gmail.com",
                full_name="Demo Customer",
                hashed_password=hash_password("Customer@123"),
                role=UserRole.CUSTOMER,
            ))
            logger.info("Created demo customer customer@gmail.com")

        if not db.scalar(select(func.count(Service.id))):
            for name, desc, cat, price, mins in SAMPLE_SERVICES:
                db.add(Service(name=name, description=desc, category=cat,
                               price=Decimal(price), duration_minutes=mins))
            logger.info("Created %d sample services", len(SAMPLE_SERVICES))

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    run()