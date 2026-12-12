from typing import Literal, Optional
from pydantic import BaseModel, Field


class OfflinePaymentRequest(BaseModel):
    invoice_id: str
    amount: float = Field(gt=0)
    method: Literal["cash", "bank_transfer", "upi_manual"]
    transaction_ref: Optional[str] = Field(default=None, max_length=120)


class OnlineOrderCreateRequest(BaseModel):
    invoice_id: str
    amount: Optional[float] = Field(default=None, gt=0)


class OnlinePaymentVerifyRequest(BaseModel):
    invoice_id: str
    order_id: str
    payment_id: str
    signature: str
    amount: float = Field(gt=0)
