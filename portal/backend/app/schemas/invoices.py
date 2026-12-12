from typing import Optional
from pydantic import BaseModel, Field


class GenerateInvoicesRequest(BaseModel):
    property_id: Optional[str] = None
    month: int = Field(ge=1, le=12)
    year: int = Field(ge=2020, le=2100)
    due_day: int = Field(default=5, ge=1, le=28)
