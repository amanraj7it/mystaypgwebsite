from typing import Any, Optional


def success_response(data: Any = None, message: str = "OK") -> dict:
    """Return consistent API success envelope."""
    return {"success": True, "data": data, "message": message}


def error_response(message: str, data: Optional[Any] = None) -> dict:
    """Return consistent API error envelope."""
    return {"success": False, "data": data, "message": message}
