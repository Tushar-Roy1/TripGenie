
from app.agents.itinerary_agent import itinerary_agent

result = itinerary_agent(
    destination="Kerala, India",
    duration=5,
    travelers=2,
    budget=15000,
    currency="INR",
    interests=["Nature", "Food", "Adventure"],
    pace="Balanced"
)

print("\n===== ITINERARY AGENT RESPONSE =====\n")
print(result)
