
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

    # Transport information
    transport_options = budget_calculation.get(
        "transport_options", {}
    )

    selected_transport = budget_calculation.get(
        "selected_transport",
        "unknown"
    )

    journey_type = transport_options.get(
        "journey_type",
        "unknown"
    )

    price_status = transport_options.get(
        "price_status",
        "unverified_estimate"
    )

    available_options = transport_options.get(
        "options", {}
    )

    # Determine optimization instructions
    if budget_optimization.get("optimized", False):
        optimization_instruction = """
        The Python optimizer has successfully created
        a proposed budget within the user's budget limit.

        Explain the original expenditure, proposed expenditure,
        savings and changes in expense categories.

        Clearly identify all reductions as proposals.
        """
    else:
        optimization_instruction = """
        Automatic budget optimization is currently disabled.

        Do not report that optimization failed.
        Do not claim that savings or expense reductions occurred.

        Explain the original budget calculation only.
        Provide general money-saving suggestions without
        inventing optimized amounts.
        """

    prompt = f"""
    You are the Budget Planning Agent of TripGenie.

    Explain the Python-calculated travel budget accurately.

    TRAVEL DETAILS:

    Departure City: {departureCity}
    Destination: {destination}
    Duration: {duration} days
    Travelers: {travelers}
    Total group budget: {budget} {currency}

    ORIGINAL PYTHON BUDGET CALCULATION:

    {budget_calculation}

    TRANSPORT INFORMATION:

    Journey Type: {journey_type}
    Selected Transport: {selected_transport}
    Price Status: {price_status}

    Available Transport Estimates:
    {available_options}

    TRANSPORT REPORTING RULES:

    1. Clearly identify whether the journey is domestic
       or international.
    2. Identify the selected transport option.
    3. Explain that all calculated transport prices are
       illustrative and unverified estimates.
    4. Show minimum and maximum estimates for available
       transport options.
    5. If train or bus is None, display it as unavailable.
    6. Do not invent prices for unavailable options.
    7. Do not add alternative transport costs to the
       original budget.
    8. Only the selected transport estimate is included
       in the original budget calculation.
    9. Do not describe illustrative prices as live fares
       or confirmed booking prices.

    BUDGET OPTIMIZATION RESULTS:

    {budget_optimization}

    OPTIMIZATION GUIDANCE:

    {optimization_instruction}

    YOUR TASKS:

    1. Explain the trip overview.
    2. Show the original expense breakdown.
    3. Show original total estimated expenditure.
    4. Show original remaining budget.
    5. Explain the original budget status.
    6. Show domestic or international transport options.
    7. Identify the selected transport.
    8. Explain budget optimization status.
    9. Provide practical money-saving suggestions.
    10. Explain important assumptions.

    STRICT CALCULATION RULES:

    - Python calculations are the single source of truth.
    - Use exact amounts supplied by Python.
    - Never modify or recalculate supplied figures.
    - Do not invent expense amounts or savings.
    - Do not invent accommodation nights.
    - Do not invent per-person amounts.
    - Clearly identify figures as estimates.
    - Do not describe unverified estimates as confirmed prices.
    - Never replace the original budget status.
    - Do not claim optimization occurred when disabled.
    - Do not include alternative transport costs in the total.
    - If transport data is unavailable, say so.

    ORIGINAL BUDGET STATUS:
    {budget_status}

    ORIGINAL TOTAL EXPENSE:
    {total_expense} {currency}

    ORIGINAL REMAINING BUDGET:
    {remaining_budget} {currency}

    OUTPUT FORMAT:

    # Trip Budget Report

    1. Trip Overview
    2. Original Expense Breakdown (Markdown table)
    3. Original Total Estimated Expenditure
    4. Original Remaining Budget
    5. Original Budget Status
    6. Transport Options
    7. Selected Transport
    8. Budget Optimization Results
    9. Money-Saving Suggestions
    10. Important Assumptions

    Make the report concise and user-friendly.

    IMPORTANT:
    Your job is to explain Python calculations.
    Never change the calculated figures.
    """

    response = llm.invoke(prompt)

    return response.content
