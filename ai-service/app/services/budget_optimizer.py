
def optimize_trip_budget(
    budget_calculation: dict,
    currency: str = "INR"
) -> dict:
    """
    Suggest a revised budget by reducing selected expenses.

    This uses configurable reduction percentages.
    It does not change the original budget calculation.
    """

    original_expenses = budget_calculation["expenses"].copy()
    total_budget = budget_calculation["total_budget"]
    original_total = budget_calculation["total_expense"]

    if original_total <= total_budget:
        return {
            "optimized": False,
            "message": "Trip is already within budget.",
            "original_total": original_total,
            "optimized_total": original_total,
            "savings": 0,
            "currency": currency,
            "optimized_expenses": original_expenses
        }

    # Maximum reduction percentages for selected categories
    reduction_limits = {
        "accommodation": 0.20,
        "activities": 0.20,
        "miscellaneous": 0.10
    }

    optimized_expenses = original_expenses.copy()

    for category, reduction_rate in reduction_limits.items():
        if category in optimized_expenses:
            optimized_expenses[category] *= (1 - reduction_rate)

    optimized_total = sum(optimized_expenses.values())
    savings = original_total - optimized_total

    return {
        "optimized": optimized_total <= total_budget,
        "message": (
            "Budget achieved."
            if optimized_total <= total_budget
            else "Budget could not be achieved with the configured reductions."
        ),
        "original_total": round(original_total, 2),
        "optimized_total": round(optimized_total, 2),
        "savings": round(savings, 2),
        "remaining_budget": round(total_budget - optimized_total, 2),
        "currency": currency,
        "optimized_expenses": {
            category: round(amount, 2)
            for category, amount in optimized_expenses.items()
        }
    }
