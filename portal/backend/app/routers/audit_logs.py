from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, Query

from app.core.database import get_database
from app.core.dependencies import require_roles
from app.core.responses import success_response
from app.core.serializers import serialize_doc

router = APIRouter(prefix="/audit-logs", tags=["Audit Logs"])


@router.get("")
async def list_audit_logs(
    entity: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    _current_user: Dict[str, Any] = Depends(require_roles("owner")),
):
    db = get_database()
    query: Dict[str, Any] = {}
    if entity:
        query["entity"] = entity
    if action:
        query["action"] = action

    logs = await db.audit_logs.find(query).sort("timestamp", -1).limit(limit).to_list(length=limit)
    user_ids = list({l["user_id"] for l in logs if l.get("user_id")})
    users = await db.users.find({"_id": {"$in": user_ids}}, {"name": 1, "email": 1, "role": 1}).to_list(length=500) if user_ids else []
    user_map = {str(u["_id"]): u for u in users}

    result = []
    for l in logs:
        item = serialize_doc(l)
        u = user_map.get(item.get("user_id", ""), {})
        item["user_name"] = u.get("name", "System")
        item["user_email"] = u.get("email", "")
        item["user_role"] = u.get("role", "")
        result.append(item)

    return success_response(data=result, message="Audit logs fetched")
