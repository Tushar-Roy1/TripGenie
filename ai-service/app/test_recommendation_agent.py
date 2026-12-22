
from app.agents.recommendation_agent import recommendation_agent

result = recommendation_agent(
    destination="Kerala, India",
    interests=["Nature", "Food", "Adventure"],
    budget=15000,
    currency="INR",
    travelers=2,
    pace="Balanced"
)

print("\n===== RECOMMENDATION AGENT RESPONSE =====\n")
print(result)
