
def calculate_trip_budget(
    budget: float,
    duration: int,
    travelers: int,
    nights: int,
    accommodation_per_night: float,
    food_per_person_per_day: float,
    transport_per_person: float,
    activities_per_person: float,
    miscellaneous_per_person: float
):
    # Validate inputs
    if budget <= 0:
        raise ValueError("Budget must be greater than zero.")

    if duration <= 0 or travelers <= 0 or nights < 0:
        raise ValueError("Invalid trip duration, travelers or nights.")

    costs = {
        "accommodation": nights * accommodation_per_night,
        "food": duration * travelers * food_per_person_per_day,
        "transport": travelers * transport_per_person,
        "activities": travelers * activities_per_person,
        "miscellaneous": travelers * miscellaneous_per_person
    }

    total_expense = sum(costs.values())
    remaining_budget = budget - total_expense

    return {
        "total_budget": round(budget, 2),
        "expenses": {
            category: round(amount, 2)
            for category, amount in costs.items()
        },
        "total_expense": round(total_expense, 2),
        "remaining_budget": round(remaining_budget, 2),
        "within_budget": total_expense <= budget,
        "budget_status": (
            "Within budget"
            if total_expense <= budget
            else "Over budget"
        )
    }
