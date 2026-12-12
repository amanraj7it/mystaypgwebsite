from typing import Optional
from pydantic import BaseModel, Field


class PropertyCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    address: str = Field(min_length=4, max_length=300)
    city: str = Field(min_length=2, max_length=80)
    total_floors: int = Field(ge=1, le=50)
    contact_number: str = Field(min_length=6, max_length=20)


class PropertyUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    address: Optional[str] = Field(default=None, min_length=4, max_length=300)
    city: Optional[str] = Field(default=None, min_length=2, max_length=80)
    total_floors: Optional[int] = Field(default=None, ge=1, le=50)
    contact_number: Optional[str] = Field(default=None, min_length=6, max_length=20)
    is_active: Optional[bool] = None
