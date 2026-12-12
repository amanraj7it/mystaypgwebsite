from typing import Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field


class ManagerCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=6, max_length=20)
    password: str = Field(min_length=6, max_length=128)
    assigned_property_ids: List[str] = Field(default_factory=list)
    permissions: Optional[Dict[str, bool]] = None


class ManagerUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, min_length=6, max_length=20)
    assigned_property_ids: Optional[List[str]] = None
    is_active: Optional[bool] = None
    permissions: Optional[Dict[str, bool]] = None


class ManagerPermissionsUpdate(BaseModel):
    permissions: Dict[str, bool]
