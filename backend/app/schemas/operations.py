from typing import Literal, Optional
from pydantic import BaseModel, Field


class ComplaintCreate(BaseModel):
    category: str = Field(min_length=2, max_length=60)
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=5, max_length=1500)


class ComplaintUpdate(BaseModel):
    status: Optional[Literal["pending", "in_progress", "resolved"]] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class FoodMenuUpsert(BaseModel):
    property_id: str
    date: str = Field(description="ISO date YYYY-MM-DD")
    breakfast: str = Field(min_length=2, max_length=400)
    lunch: str = Field(min_length=2, max_length=400)
    dinner: str = Field(min_length=2, max_length=400)
    is_special: bool = False
    notes: Optional[str] = Field(default="", max_length=400)


class NoticeCreate(BaseModel):
    property_id: str
    title: str = Field(min_length=3, max_length=150)
    body: str = Field(min_length=3, max_length=2000)
    priority: Literal["normal", "urgent"] = "normal"


class LeaveCreate(BaseModel):
    from_date: str
    to_date: str
    reason: str = Field(min_length=3, max_length=600)


class LeaveReview(BaseModel):
    status: Literal["approved", "rejected"]


class VisitorCreate(BaseModel):
    property_id: str
    student_id: str
    visitor_name: str = Field(min_length=2, max_length=120)
    relation: str = Field(min_length=2, max_length=60)
    phone: str = Field(min_length=6, max_length=20)
    purpose: str = Field(min_length=2, max_length=300)
    in_time: Optional[str] = None


class MaintenanceCreate(BaseModel):
    property_id: str
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=3, max_length=1200)
    priority: Literal["low", "medium", "high"] = "medium"
    assigned_to: Optional[str] = None
    due_date: Optional[str] = None


class MaintenanceUpdate(BaseModel):
    status: Optional[Literal["open", "in_progress", "done"]] = None
    priority: Optional[Literal["low", "medium", "high"]] = None
    assigned_to: Optional[str] = None
    due_date: Optional[str] = None
