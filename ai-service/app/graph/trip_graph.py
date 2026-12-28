
import time
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

from app.agents.destination_agent import destination_agent
from app.agents.budget_agent import budget_agent
from app.agents.itinerary_agent import itinerary_agent
from app.agents.recommendation_agent import recommendation_agent

from app.services.final_budget_summary import create_final_budget_summary
from app.services.budget_calculator import calculate_trip_budget
from app.services.itinerary_validator import validate_itinerary
from app.services.recommendation_budget_checker import (
    check_recommendation_budget
)


# Shared state used by all agents
class TripState(TypedDict, total=False):
    destination: str
    duration: int
    travelers: int
    budget: float
    currency: str
    interests: list[str]
    pace: str

    itinerary_validation: dict
    budget_calculation: dict
    recommendation_budget_check: dict
    final_budget_summary: dict

    destination_result: str
    budget_result: str
    itinerary_result: str
    recommendation_result: dict


# Agent 1: Destination
def run_destination_agent(state: TripState):
    start = time.time()
    print("\n[START] Destination Agent")

    try:
        result = destination_agent(
            destination=state["destination"],
            interests=state["interests"]
        )

        print(f"[DONE] Destination Agent: {time.time() - start:.2f}s")

        return {"destination_result": result}

    except Exception as e:
        print(f"[ERROR] Destination Agent: {e}")
        raise


# Agent 2: Budget
def run_budget_agent(state: TripState):
    start = time.time()
    print("\n[START] Budget Agent")

    try:
        budget_calculation = calculate_trip_budget(
            budget=state["budget"],
            duration=state["duration"],
            travelers=state["travelers"],
            nights=max(state["duration"] - 1, 0),
            accommodation_per_night=1500,
            food_per_person_per_day=250,
            transport_per_person=1000,
            activities_per_person=750,
            miscellaneous_per_person=250
        )

        result = budget_agent(
            destination=state["destination"],
            budget=state["budget"],
            currency=state["currency"],
            duration=state["duration"],
            travelers=state["travelers"],
            budget_calculation=budget_calculation
        )

        print(f"[DONE] Budget Agent: {time.time() - start:.2f}s")

        return {
            "budget_result": result,
            "budget_calculation": budget_calculation
        }

    except Exception as e:
        print(f"[ERROR] Budget Agent: {e}")
        raise


# Agent 3: Itinerary

# Agent 3: Itinerary
def run_itinerary_agent(state: TripState):
    start = time.time()
    print("\n[START] Itinerary Agent")

    try:
        result = itinerary_agent(
            destination=state["destination"],
            duration=state["duration"],
            travelers=state["travelers"],
            budget=state["budget"],
            currency=state["currency"],
            interests=state["interests"],
            pace=state["pace"],
            destination_context=state["destination_result"],
            budget_context=state["budget_result"],
            budget_calculation=state["budget_calculation"]
        )

        # Debug: inspect the original Gemini output
        print("\n========== RAW GEMINI ITINERARY ==========")
        print(result)
        print("========== END RAW GEMINI ITINERARY ==========\n")

        validation = validate_itinerary(
            itinerary=result,
            duration=state["duration"]
        )

        print(f"[DONE] Itinerary Agent: {time.time() - start:.2f}s")

        return {
            "itinerary_result": result,
            "itinerary_validation": validation
        }

    except Exception as e:
        print(f"[ERROR] Itinerary Agent: {e}")
        raise


# Agent 4: Recommendations
def run_recommendation_agent(state: TripState):
    start = time.time()
    print("\n[START] Recommendation Agent")

    try:
        # Keep only concise context needed for recommendations
        destination_context = state["destination_result"][:2500]
        budget_context = state["budget_result"][:1500]
        itinerary_context = state["itinerary_result"][:2500]

        # Generate structured recommendations
        result = recommendation_agent(
            destination=state["destination"],
            interests=state["interests"],
            budget=state["budget"],
            currency=state["currency"],
            travelers=state["travelers"],
            pace=state["pace"],
            destination_context=destination_context,
            budget_context=budget_context,
            itinerary_context=itinerary_context,
            itinerary_validation_context=str(
                state["itinerary_validation"]
            )
        )

        # Check optional recommendation costs
        budget_check = check_recommendation_budget(
            recommendations=result["recommendations"],
            remaining_budget=state["budget_calculation"]["remaining_budget"],
            travelers=state["travelers"]
        )

        # Generate final budget summary
        final_summary = create_final_budget_summary(
            budget_calculation=state["budget_calculation"],
            recommendation_budget_check=budget_check
        )

        print(
            f"[DONE] Recommendation Agent: {time.time() - start:.2f}s"
        )

        return {
            "recommendation_result": result,
            "recommendation_budget_check": budget_check,
            "final_budget_summary": final_summary
        }

    except Exception as e:
        print(f"[ERROR] Recommendation Agent: {e}")
        raise


# Build LangGraph workflow
builder = StateGraph(TripState)

builder.add_node("destination", run_destination_agent)
builder.add_node("budget", run_budget_agent)
builder.add_node("itinerary", run_itinerary_agent)
builder.add_node("recommendations", run_recommendation_agent)


# Define execution order
builder.add_edge(START, "destination")
builder.add_edge("destination", "budget")
builder.add_edge("budget", "itinerary")
builder.add_edge("itinerary", "recommendations")
builder.add_edge("recommendations", END)


# Compile graph
trip_graph = builder.compile()
