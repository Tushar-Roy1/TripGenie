
def create_final_budget_summary(
    budget_calculation: dict,
    recommendation_budget_check: dict
) -> dict:

    original_budget = budget_calculation["total_budget"]
    existing_expenses = budget_calculation["total_expense"]
    original_remaining = budget_calculation["remaining_budget"]

    known_optional_cost = recommendation_budget_check[
        "known_estimated_group_cost"
    ]

    unknown_cost_count = recommendation_budget_check[
        "unknown_cost_count"
    ]

    if unknown_cost_count > 0:
        projected_expenses = None
        projected_remaining = None
        status = "Cannot confirm - some costs are unknown"

    else:
        projected_expenses = round(
            existing_expenses + known_optional_cost, 2
        )

        projected_remaining = round(
            original_budget - projected_expenses, 2
        )

        status = (
            "Within budget"
            if projected_remaining >= 0
            else "Over budget"
        )

    return {
        "total_budget": original_budget,
        "existing_expenses": existing_expenses,
        "original_remaining_budget": original_remaining,
        "known_optional_recommendation_cost": known_optional_cost,
        "projected_total_expenses": projected_expenses,
        "projected_remaining_budget": projected_remaining,
        "unknown_recommendation_costs": unknown_cost_count,
        "budget_status": status,
        "prices_are_verified": False
    }
