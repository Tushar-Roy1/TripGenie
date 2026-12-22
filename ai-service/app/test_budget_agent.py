
from app.agents.budget_agent import budget_agent

result = budget_agent(
    destination="Kerala, India",
    budget=15000,
    currency="INR",
    duration=5,
    travelers=2
)

print("\n===== BUDGET AGENT RESPONSE =====\n")
print(result)
