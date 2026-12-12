from datetime import datetime, timezone
from typing import Any, Dict, Optional
from bson import ObjectId

from app.core.database import get_database


async def log_audit(
    user_id: ObjectId | str,
    action: str,
    entity: str,
    entity_id: ObjectId | str,
    details: Optional[Dict[str, Any]] = None,
) -> None:
    """Write an immutable audit log record for every mutation."""
    db = get_database()
    uid = user_id if isinstance(user_id, ObjectId) else ObjectId(str(user_id))
    eid = str(entity_id)
    await db.audit_logs.insert_one(
        {
            "user_id": uid,
            "action": action,
            "entity": entity,
            "entity_id": eid,
            "details": details or {},
            "timestamp": datetime.now(timezone.utc),
        }
    )
