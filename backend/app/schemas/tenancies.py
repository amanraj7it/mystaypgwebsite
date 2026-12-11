from typing import Optional
from pydantic import BaseModel, Field


class CheckInRequest(BaseModel):
    student_id: str
    property_id: str
    room_id: str
    bed_id: str
    check_in_date: str = Field(description="ISO date YYYY-MM-DD")
    monthly_rent: float = Field(gt=0)
    security_deposit: float = Field(ge=0, default=0)


class CheckOutRequest(BaseModel):
    check_out_date: Optional[str] = None
