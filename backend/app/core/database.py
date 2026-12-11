from typing import Optional
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo import ASCENDING, DESCENDING

from app.core.config import get_settings

_client: Optional[AsyncIOMotorClient] = None
_db: Optional[AsyncIOMotorDatabase] = None


async def connect_to_mongo() -> AsyncIOMotorDatabase:
    """Initialize Motor client, verify connectivity, and ensure indexes."""
    global _client, _db
    settings = get_settings()
    _client = AsyncIOMotorClient(settings.mongodb_uri, serverSelectionTimeoutMS=5000)
    _db = _client[settings.mongodb_db_name]
    await _client.admin.command("ping")
    await ensure_indexes(_db)
    return _db


async def close_mongo_connection() -> None:
    """Close Motor client on application shutdown."""
    global _client, _db
    if _client is not None:
        _client.close()
    _client = None
    _db = None


def get_database() -> AsyncIOMotorDatabase:
    """Return active database instance."""
    if _db is None:
        raise RuntimeError("Database connection is not initialized.")
    return _db


async def ensure_indexes(db: AsyncIOMotorDatabase) -> None:
    """Create all required MongoDB collection indexes."""
    await db.users.create_index([("email", ASCENDING)], unique=True)
    await db.users.create_index([("role", ASCENDING)])

    await db.properties.create_index([("owner_id", ASCENDING)])

    await db.rooms.create_index([("property_id", ASCENDING)])
    await db.rooms.create_index([("property_id", ASCENDING), ("room_number", ASCENDING)], unique=True)

    await db.tenancies.create_index([("student_id", ASCENDING)])
    await db.tenancies.create_index([("property_id", ASCENDING)])
    await db.tenancies.create_index([("status", ASCENDING)])

    await db.rent_invoices.create_index([("status", ASCENDING)])
    await db.rent_invoices.create_index([("property_id", ASCENDING)])
    await db.rent_invoices.create_index(
        [("tenancy_id", ASCENDING), ("month", ASCENDING), ("year", ASCENDING)],
        unique=True,
    )

    await db.payments.create_index([("invoice_id", ASCENDING)])
    await db.payments.create_index([("created_at", DESCENDING)])
    await db.payments.create_index([("receipt_number", ASCENDING)], unique=True)

    await db.complaints.create_index([("property_id", ASCENDING)])
    await db.complaints.create_index([("student_id", ASCENDING)])
    await db.complaints.create_index([("status", ASCENDING)])

    await db.expenses.create_index([("property_id", ASCENDING), ("date", DESCENDING)])
    await db.food_menus.create_index([("property_id", ASCENDING), ("date", ASCENDING)], unique=True)
    await db.notices.create_index([("property_id", ASCENDING), ("created_at", DESCENDING)])
    await db.documents.create_index([("student_id", ASCENDING)])
    await db.leave_requests.create_index([("property_id", ASCENDING), ("student_id", ASCENDING)])
    await db.visitors.create_index([("property_id", ASCENDING), ("in_time", DESCENDING)])
    await db.maintenance_tasks.create_index([("property_id", ASCENDING), ("status", ASCENDING)])
    await db.audit_logs.create_index([("timestamp", DESCENDING)])
