
from typing import Optional, Literal
from pydantic import BaseModel, Field


class Recommendation(BaseModel):
    name: str

    category: Literal[
        "Nature",
        "Food",
        "Adventure",
        "Culture",
        "Entertainment"
    ]

    reason: str

    suggested_day: Optional[int] = Field(
        default=None,
        ge=1
    )

    estimated_cost_per_person: Optional[float] = Field(
        default=None,
        ge=0
    )

    price_status: Literal[
        "known",
        "unverified",
        "unknown"
    ] = "unknown"


class RecommendationResult(BaseModel):
    recommendations: list[Recommendation]
    note: str = "Recommendations generated based on your travel preferences."
