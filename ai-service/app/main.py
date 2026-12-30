
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
import logging
from app.graph.trip_graph import trip_graph
logger = logging.getLogger(__name__)

app = FastAPI(
    title="TripGenie AI Service",
    description="Multi-agent AI travel planning backend",
    version="1.0.0"
)


# Request model
class TripRequest(BaseModel):
    destination: str = Field(min_length=2)
    departureCity: str = Field(min_length=2)
    startDate: str
    endDate: str
    duration: int = Field(gt=0, le=14)
    travelers: int = Field(gt=0)
    budget: float = Field(gt=0)
    currency: str = "INR"
    interests: list[str] = Field(min_length=1)
    pace: str = "Balanced"
    travelStyle: str = "Standard"
    accommodationPreference: str = "3-Star"


# Home endpoint
@app.get("/")
def home():
    return {
        "success": True,
        "message": "Welcome to TripGenie AI Service!",
        "status": "running"
    }


# Health check
@app.get("/health")
def health_check():
    return {
        "success": True,
        "status": "healthy",
        "service": "TripGenie AI"
    }


# Generate trip using multi-agent workflow
@app.post("/api/trips/generate")
def generate_trip(request: TripRequest):

    try:
        # Convert request into dictionary
        trip_input = request.model_dump()

        # Execute LangGraph workflow
        result = trip_graph.invoke(trip_input)

        # Return structured response
        return {
            "success": True,
            "message": "Trip generated successfully",

            "trip_details": trip_input,

            "budget_calculation": result["budget_calculation"],

            "destination": result["destination_result"],

            "budget_report": result["budget_result"],

            "itinerary": result["itinerary_result"],

            "itinerary_validation": result["itinerary_validation"],

            "recommendations": result["recommendation_result"],

            "recommendation_budget_check": result[
                "recommendation_budget_check"
            ],

            "final_budget_summary": result["final_budget_summary"]
        }

    except Exception as exc:
        logger.exception("Trip generation failed")

        raise HTTPException(
            status_code=500,
            detail=str(exc)
        ) from exc
