from typing import Dict, Optional
from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=1)


class ProfileUpdateRequest(BaseModel):
    phone: Optional[str] = Field(default=None, min_length=6, max_length=20)
    photo_url: Optional[str] = Field(default=None, max_length=500)
    emergency_contact: Optional[Dict[str, str]] = None


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=6, max_length=128)
