import asyncio
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorClient

from app.core.config import get_settings
from app.core.database import ensure_indexes
from app.core.security import hash_password


async def seed_owner() -> None:
    """Create the initial Owner user if not already present."""
    settings = get_settings()
    client = AsyncIOMotorClient(settings.mongodb_uri, serverSelectionTimeoutMS=5000)
    db = client[settings.mongodb_db_name]
    try:
        await client.admin.command("ping")
        await ensure_indexes(db)

        existing = await db.users.find_one({"email": settings.owner_email.lower()})
        if existing:
            print(f"[seed_owner] Owner account already exists: {settings.owner_email}")
            return

        doc = {
            "name": settings.owner_name,
            "email": settings.owner_email.lower(),
            "phone": settings.owner_phone,
            "password_hash": hash_password(settings.owner_password),
            "role": "owner",
            "assigned_property_ids": [],
            "permissions": {},
            "is_active": True,
            "created_at": datetime.now(timezone.utc),
        }
        result = await db.users.insert_one(doc)
        print(f"[seed_owner] Created owner {settings.owner_email} (id={result.inserted_id})")
    finally:
        client.close()


if __name__ == "__main__":
    asyncio.run(seed_owner())
