
from app.graph.trip_graph import trip_graph

# Initial travel requirements
trip_input = {
    "destination": "Kerala, India",
    "duration": 5,
    "travelers": 2,
    "budget": 15000,
    "currency": "INR",
    "interests": ["Nature", "Food", "Adventure"],
    "pace": "Balanced"
}

print("\n===== TRIPGENIE MULTI-AGENT WORKFLOW STARTED =====\n")

# Execute all agents through LangGraph
result = trip_graph.invoke(trip_input)

print("\n===== PYTHON BUDGET CALCULATION =====\n")
print(result["budget_calculation"])

print("\n===== DESTINATION AGENT =====\n")
print(result["destination_result"])

print("\n===== BUDGET AGENT =====\n")
print(result["budget_result"])

print("\n===== ITINERARY AGENT =====\n")
print(result["itinerary_result"])

print("\n===== ITINERARY VALIDATION =====\n")
print(result["itinerary_validation"])

print("\n===== RECOMMENDATION AGENT =====\n")
print(result["recommendation_result"])

print("\n===== RECOMMENDATION BUDGET CHECK =====\n")
print(result["recommendation_budget_check"])

print("\n===== FINAL BUDGET SUMMARY =====\n")
print(result["final_budget_summary"])

print("\n===== ALL AGENTS COMPLETED =====\n")
