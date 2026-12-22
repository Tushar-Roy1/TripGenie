
def check_recommendation_budget(
    recommendations: list[dict],
    remaining_budget: float,
    travelers: int
) -> dict:

    if travelers <= 0:
        raise ValueError("Traveler count must be greater than zero.")

    if not isinstance(remaining_budget, (int, float)):
        raise ValueError("Remaining budget must be a valid number.")

    known_cost_per_person = 0.0
    unknown_cost_count = 0

    for recommendation in recommendations:
        cost = recommendation.get("estimated_cost_per_person")

        if cost is None:
            unknown_cost_count += 1
            continue

        if cost < 0:
            raise ValueError("Recommendation cost cannot be negative.")

        known_cost_per_person += cost

    known_group_cost = known_cost_per_person * travelers
    all_costs_known = unknown_cost_count == 0

    if not all_costs_known:
        budget_status = "Cannot confirm - some costs are unknown"
        within_budget = None

    elif known_group_cost <= max(remaining_budget, 0):
        budget_status = "Within budget"
        within_budget = True

    else:
        budget_status = "Exceeds remaining budget"
        within_budget = False

    return {
        "known_estimated_cost_per_person": round(known_cost_per_person, 2),
        "known_estimated_group_cost": round(known_group_cost, 2),
        "remaining_budget": round(remaining_budget, 2),
        "unknown_cost_count": unknown_cost_count,
        "all_costs_known": all_costs_known,
        "within_budget": within_budget,
        "budget_status": budget_status
    }
