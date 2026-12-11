from typing import Dict, Optional
from pydantic import BaseModel, EmailStr, Field


class StudentCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=6, max_length=20)
    password: str = Field(min_length=6, max_length=128, default="Student@123")
    property_id: Optional[str] = None
    emergency_contact: Optional[Dict[str, str]] = None


class StudentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, min_length=6, max_length=20)
    is_active: Optional[bool] = None
    property_id: Optional[str] = None
    emergency_contact: Optional[Dict[str, str]] = None
