
from app.agents.destination_agent import destination_agent

result = destination_agent(
    destination="Kerala, India",
    interests=["Nature", "Food", "Adventure"]
)

print("\n===== DESTINATION AGENT RESPONSE =====\n")
print(result)
