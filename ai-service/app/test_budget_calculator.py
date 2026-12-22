
from app.services.budget_calculator import calculate_trip_budget

result = calculate_trip_budget(
    budget=15000,
    duration=5,
    travelers=2,
    nights=4,
    accommodation_per_night=1500,
    food_per_person_per_day=250,
    transport_per_person=1000,
    activities_per_person=750,
    miscellaneous_per_person=250
)

print("\n===== TRIPGENIE BUDGET CALCULATOR =====\n")

for category, amount in result["expenses"].items():
    print(f"{category.title()}: ₹{amount:,.2f}")

print("\nTotal Budget:", f"₹{result['total_budget']:,.2f}")
print("Total Expense:", f"₹{result['total_expense']:,.2f}")
print("Remaining:", f"₹{result['remaining_budget']:,.2f}")
print("Status:", result["budget_status"])
