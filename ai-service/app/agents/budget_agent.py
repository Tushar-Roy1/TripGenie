
import os
from dotenv import load_dotenv
from langchain_groq import ChatGroq

load_dotenv()

llm = ChatGroq(
    model="openai/gpt-oss-20b",
    temperature=0.1,
    max_tokens=2000,
    api_key=os.getenv("GROQ_API_KEY")
)


def budget_agent(
    destination: str,
    departureCity: str,
    budget: float,
    currency: str,
    duration: int,
    travelers: int,
    budget_calculation: dict
):
    # Original budget calculation
    budget_status = budget_calculation["budget_status"]
    total_expense = budget_calculation["total_expense"]
    remaining_budget = budget_calculation["remaining_budget"]

    # Budget optimization results
    budget_optimization = budget_calculation.get(
        "budget_optimization", {}
    )

    # Determine optimization instructions
    if budget_optimization:
        if budget_optimization.get("optimized", False):
            optimization_instruction = """
            The Python optimizer has successfully created
            a proposed budget within the user's budget limit.

            Explain:
            - Original estimated expenditure.
            - Optimized estimated expenditure.
            - Proposed savings.
            - Optimized remaining budget.
            - Changes in the expense categories.

            Clearly explain that these are proposed reductions,
            not confirmed market prices.
            """
        else:
            optimization_instruction = """
            The Python optimizer could not bring the trip
            within the user's budget using the configured
            expense reductions.

            Explain the optimized estimate and how much
            the trip still exceeds the budget.

            Suggest reviewing the expense assumptions.
            """
    else:
        optimization_instruction = """
        No budget optimization result is available.

        Explain the original budget calculation and provide
        general money-saving suggestions without inventing
        optimized amounts.
        """

    prompt = f"""
    You are the Budget Planning Agent of TripGenie.

    Your responsibility is to explain the Python-calculated
    travel budget and optimization results clearly and accurately.

    TRAVEL DETAILS:

    Departure City: {departureCity}
    Destination: {destination}
    Duration: {duration} days
    Travelers: {travelers}
    Total group budget: {budget} {currency}

    ORIGINAL PYTHON BUDGET CALCULATION (SOURCE OF TRUTH):

    {budget_calculation}

    BUDGET OPTIMIZATION RESULTS:

    {budget_optimization}

    TRANSPORT OPTIONS:

    Explain the available train, bus and flight estimates
    provided inside the Python budget calculation.

    - Clearly identify these as illustrative estimates.
    - Mention that train is currently used as the default
      transport option in the original total budget.
    - Show alternative bus and flight estimates separately.
    - Do not add alternative transport costs to the total.

    YOUR TASKS:

    1. Explain the trip overview.
    2. Show the original expense breakdown.
    3. Show original total estimated expenditure.
    4. Show original remaining budget.
    5. Explain the original budget status.
    6. Show transport options separately.
    7. Explain the budget optimization results.
    8. Show optimized expense breakdown when available.
    9. Show proposed savings and optimized remaining budget.
    10. Suggest practical ways to save money.
    11. Explain important assumptions.

    BUDGET OPTIMIZATION GUIDANCE:

    {optimization_instruction}

    STRICT CALCULATION RULES:

    - Python calculations are the single source of truth.
    - Use exact amounts supplied by Python.
    - Never modify or recalculate supplied figures.
    - Do not invent expense amounts or savings.
    - Do not invent accommodation nights.
    - Do not invent per-person amounts.
    - Clearly identify all figures as estimates.
    - Do not describe proposed reductions as confirmed prices.
    - Never replace the original budget status with the
      optimized budget status.
    - If the original budget is over budget but the
      optimized budget is within budget, explain both
      statuses separately.
    - If optimization data is unavailable, do not invent it.

    ORIGINAL BUDGET STATUS:

    {budget_status}

    ORIGINAL TOTAL EXPENSE:

    {total_expense} {currency}

    ORIGINAL REMAINING BUDGET:

    {remaining_budget} {currency}

    OUTPUT FORMAT:

    # Trip Budget Report

    Include:

    1. Trip Overview
    2. Original Expense Breakdown (Markdown table)
    3. Original Total Estimated Expenditure
    4. Original Remaining Budget
    5. Original Budget Status
    6. Transport Options
    7. Budget Optimization Results
    8. Optimized Expense Breakdown
    9. Money-Saving Suggestions
    10. Important Assumptions

    Make the report concise, readable and user-friendly.

    IMPORTANT:

    Your job is to explain Python calculations and
    optimization results. Never change the calculated figures.
    """

    response = llm.invoke(prompt)

    return response.content
