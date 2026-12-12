from typing import Literal, Optional
from pydantic import BaseModel, Field


class RoomCreate(BaseModel):
    property_id: str
    room_number: str = Field(min_length=1, max_length=20)
    floor: int = Field(ge=0, le=50)
    type: Literal["single", "double", "triple", "quad"]
    rent_amount: float = Field(gt=0)


class RoomUpdate(BaseModel):
    room_number: Optional[str] = Field(default=None, min_length=1, max_length=20)
    floor: Optional[int] = Field(default=None, ge=0, le=50)
    type: Optional[Literal["single", "double", "triple", "quad"]] = None
    rent_amount: Optional[float] = Field(default=None, gt=0)
    is_active: Optional[bool] = None


class BedAssignRequest(BaseModel):
    bed_number: str
    student_id: Optional[str] = None
    status: Literal["vacant", "occupied"]
