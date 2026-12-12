from typing import Literal, Optional
from pydantic import BaseModel, Field


class ExpenseCreate(BaseModel):
    property_id: str
    category: Literal["food", "electricity", "water", "salary", "maintenance", "other"]
    amount: float = Field(gt=0)
    date: str = Field(description="ISO date YYYY-MM-DD")
    description: str = Field(min_length=2, max_length=400)


class ExpenseUpdate(BaseModel):
    category: Optional[Literal["food", "electricity", "water", "salary", "maintenance", "other"]] = None
    amount: Optional[float] = Field(default=None, gt=0)
    date: Optional[str] = None
    description: Optional[str] = Field(default=None, min_length=2, max_length=400)
