from app.agents.destination_agent import destination_agent

result = destination_agent(
    destination="Darjeeling",
    interests=["Mountains", "Nature", "Photography"]
)

print("\n===== GEMINI RESPONSE =====\n")
print(result)