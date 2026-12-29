
import time
from typing import TypedDict

from langgraph.graph import StateGraph, START, END

from app.agents.destination_agent import destination_agent
from app.agents.budget_agent import budget_agent
from app.agents.itinerary_agent import itinerary_agent
from app.agents.recommendation_agent import recommendation_agent

from app.services.budget_optimizer import optimize_trip_budget
from app.services.final_budget_summary import create_final_budget_summary
from app.services.budget_calculator import calculate_trip_budget

from app.services.transport_service import (
    get_city_coordinates,
    calculate_distance,
    get_road_distance,
    estimate_transport_cost
)

from app.services.itinerary_validator import validate_itinerary

from app.services.recommendation_budget_checker import (
    check_recommendation_budget
)


# ==========================================
# Shared State Used By All Agents
# ==========================================

class TripState(TypedDict, total=False):
    destination: str
    departureCity: str
    startDate: str
    endDate: str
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


# ==========================================
# Agent 1: Destination Agent
# ==========================================

def run_destination_agent(state: TripState):
    start = time.time()
    print("\n[START] Destination Agent")

    try:
        result = destination_agent(
            destination=state["destination"],
            interests=state["interests"]
        )

        print(
            f"[DONE] Destination Agent: "
            f"{time.time() - start:.2f}s"
        )

        return {
            "destination_result": result
        }

    except Exception as e:
        print(f"[ERROR] Destination Agent: {e}")
        raise


# ==========================================
# Agent 2: Budget Agent
# ==========================================

def run_budget_agent(state: TripState):
    start = time.time()
    print("\n[START] Budget Agent")

    try:
        # Step 1: Get departure and destination coordinates
        departure = get_city_coordinates(
            state["departureCity"]
        )

        destination = get_city_coordinates(
            state["destination"]
        )

        if not departure or not destination:
            raise ValueError(
                "Unable to find departure city or destination coordinates."
            )

        # Step 2: Calculate straight-line distance
        straight_distance = calculate_distance(
            departure["latitude"],
            departure["longitude"],
            destination["latitude"],
            destination["longitude"]
        )

        # Step 3: Calculate road distance
        road_distance = get_road_distance(
            departure,
            destination
        )

        if road_distance is None:
            raise ValueError(
                "Unable to calculate road distance for this route."
            )

        # Step 4: Estimate transport costs
        transport_estimate = estimate_transport_cost(
            straight_distance_km=straight_distance,
            road_distance_km=road_distance,
            travelers=state["travelers"]
        )

        # Step 5: Calculate duration and accommodation
        duration = state["duration"]
        nights = max(duration - 1, 0)
        accommodation_rate = 1500

        print("\n[DEBUG] Budget Calculation Inputs")
        print("Duration:", duration)
        print("Nights:", nights)
        print("Accommodation rate:", accommodation_rate)
        print(
            "Expected accommodation cost:",
            nights * accommodation_rate
        )

        # Step 6: Calculate original trip budget
        # Train is currently the default transport option.
        budget_calculation = calculate_trip_budget(
            budget=state["budget"],
            duration=duration,
            travelers=state["travelers"],
            nights=nights,
            accommodation_per_night=accommodation_rate,
            food_per_person_per_day=250,
            transport_per_person=(
                transport_estimate["options"]["train"]
                / state["travelers"]
            ),
            activities_per_person=750,
            miscellaneous_per_person=250
        )

        # Step 7: Run automatic budget optimization
        optimization_result = optimize_trip_budget(
            budget_calculation=budget_calculation,
            currency=state["currency"]
        )

        # Step 8: Attach optimization and transport results
        budget_calculation["budget_optimization"] = (
            optimization_result
        )

        budget_calculation["transport_options"] = (
            transport_estimate
        )

        print("\n[DEBUG] Budget Optimization:")
        print(optimization_result)

        # Step 9: Generate AI budget report
        result = budget_agent(
            destination=state["destination"],
            departureCity=state["departureCity"],
            budget=state["budget"],
            currency=state["currency"],
            duration=duration,
            travelers=state["travelers"],
            budget_calculation=budget_calculation
        )

        print("\n[DEBUG] Final Budget Calculation:")
        print(budget_calculation)

        print(
            f"\n[DONE] Budget Agent: "
            f"{time.time() - start:.2f}s"
        )

        return {
            "budget_result": result,
            "budget_calculation": budget_calculation
        }

    except Exception as e:
        print(f"[ERROR] Budget Agent: {e}")
        raise


# ==========================================
# Agent 3: Itinerary Agent
# ==========================================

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

        # Debug: inspect original Gemini output
        print("\n========== RAW GEMINI ITINERARY ==========")
        print(result)
        print("========== END RAW GEMINI ITINERARY ==========\n")

        # Step 1: Validate itinerary
        validation = validate_itinerary(
            itinerary=result,
            duration=state["duration"]
        )

        print("\n[DEBUG] Itinerary Validation:")
        print(validation)

        print(
            f"[DONE] Itinerary Agent: "
            f"{time.time() - start:.2f}s"
        )

        return {
            "itinerary_result": result,
            "itinerary_validation": validation
        }

    except Exception as e:
        print(f"[ERROR] Itinerary Agent: {e}")
        raise


# ==========================================
# Agent 4: Recommendation Agent
# ==========================================

def run_recommendation_agent(state: TripState):
    start = time.time()
    print("\n[START] Recommendation Agent")

    try:
        # Step 1: Prepare contexts
        destination_context = (
            state["destination_result"][:2500]
        )

        budget_context = (
            state["budget_result"][:1500]
        )

        itinerary_context = (
            state["itinerary_result"][:2500]
        )

        itinerary_validation_context = str(
            state["itinerary_validation"]
        )

        print("\n[DEBUG] Itinerary Validation:")
        print(itinerary_validation_context)

        # Step 2: Generate recommendations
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
            itinerary_validation_context=(
                itinerary_validation_context
            )
        )
# Step 2.1: Debug final recommendations
        print("\n[DEBUG] Final Filtered Recommendations:")
        for recommendation in result["recommendations"]:
            print("-", recommendation["name"])

        # Step 3: Get available remaining budget
        budget_calculation = state["budget_calculation"]

        budget_optimization = budget_calculation.get(
            "budget_optimization", {}
        )

        if budget_optimization.get("optimized", False):
            available_budget = (
                budget_optimization["remaining_budget"]
            )
        else:
            available_budget = (
                budget_calculation["remaining_budget"]
            )

        print(
            "\n[DEBUG] Available Budget for Recommendations:"
        )
        print(available_budget)

        # Step 4: Check recommendation costs
        budget_check = check_recommendation_budget(
            recommendations=result["recommendations"],
            remaining_budget=available_budget,
            travelers=state["travelers"]
        )

        # Step 5: Generate final budget summary
        final_summary = create_final_budget_summary(
            budget_calculation=budget_calculation,
            recommendation_budget_check=budget_check
        )

        print("\n[DEBUG] Recommendation Budget Check:")
        print(budget_check)

        print("\n[DEBUG] Final Budget Summary:")
        print(final_summary)

        print(
            f"\n[DONE] Recommendation Agent: "
            f"{time.time() - start:.2f}s"
        )

        return {
            "recommendation_result": result,
            "recommendation_budget_check": budget_check,
            "final_budget_summary": final_summary
        }

    except Exception as e:
        print(f"[ERROR] Recommendation Agent: {e}")
        raise


# ==========================================
# Build LangGraph Workflow
# ==========================================

builder = StateGraph(TripState)

builder.add_node(
    "destination",
    run_destination_agent
)

builder.add_node(
    "budget",
    run_budget_agent
)

builder.add_node(
    "itinerary",
    run_itinerary_agent
)

builder.add_node(
    "recommendations",
    run_recommendation_agent
)


# ==========================================
# Define Execution Order
# ==========================================

builder.add_edge(START, "destination")
builder.add_edge("destination", "budget")
builder.add_edge("budget", "itinerary")
builder.add_edge("itinerary", "recommendations")
builder.add_edge("recommendations", END)


# ==========================================
# Compile Graph
# ==========================================

trip_graph = builder.compile()
