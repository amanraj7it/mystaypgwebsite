from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from bson import ObjectId
from fastapi import HTTPException, status


def to_object_id(value: str, field_name: str = "id") -> ObjectId:
    """Parse a string into a BSON ObjectId or raise 400."""
    if not value or not ObjectId.is_valid(value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {field_name}: {value}",
        )
    return ObjectId(value)


def serialize_value(val: Any) -> Any:
    """Recursively convert ObjectIds and datetimes for JSON responses."""
    if isinstance(val, ObjectId):
        return str(val)
    if isinstance(val, datetime):
        if val.tzinfo is None:
            return val.replace(tzinfo=timezone.utc).isoformat()
        return val.isoformat()
    if isinstance(val, list):
        return [serialize_value(item) for item in val]
    if isinstance(val, dict):
        return {k: serialize_value(v) for k, v in val.items()}
    return val


def serialize_doc(doc: Optional[Dict[str, Any]], exclude: Optional[List[str]] = None) -> Optional[Dict[str, Any]]:
    """Convert MongoDB document _id to string id and strip sensitive fields."""
    if doc is None:
        return None
    skip = set(exclude or [])
    result: Dict[str, Any] = {}
    for k, v in doc.items():
        if k in skip:
            continue
        if k == "_id":
            result["id"] = str(v)
        else:
            result[k] = serialize_value(v)
    return result


def serialize_docs(docs: List[Dict[str, Any]], exclude: Optional[List[str]] = None) -> List[Dict[str, Any]]:
    """Serialize a list of MongoDB documents."""
    return [serialize_doc(d, exclude=exclude) for d in docs if d is not None]
