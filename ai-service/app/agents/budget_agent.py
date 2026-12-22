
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
    budget: float,
    currency: str,
    duration: int,
    travelers: int,
    budget_calculation: dict
):
    prompt = f"""
    You are the Budget Planning Agent of TripGenie.

    Your responsibility is to explain the Python-calculated
    travel budget clearly and accurately.

    TRAVEL DETAILS:

    Destination: {destination}
    Duration: {duration} days
    Travelers: {travelers}
    Total group budget: {budget} {currency}

    PYTHON BUDGET CALCULATION (SOURCE OF TRUTH):

    {budget_calculation}

    YOUR TASKS:

    1. Explain the expense breakdown.
    2. Show accommodation expenses.
    3. Show food expenses.
    4. Show transportation expenses.
    5. Show activities expenses.
    6. Show miscellaneous expenses.
    7. Show total estimated expenditure.
    8. Show remaining budget.
    9. Explain whether the trip is within budget.
    10. Suggest practical ways to save money without
        changing the calculated figures.

    STRICT CALCULATION RULES:

    - The Python calculation is the single source of truth.
    - Use the exact amounts supplied in the calculation.
    - Never recalculate, modify, round differently,
      or invent expense amounts.
    - Do not add expenses that are absent from the calculation.
    - Do not invent the number of accommodation nights.
    - Do not describe accommodation as five nights or
      any other duration unless explicitly provided.
    - Do not claim that estimated prices are verified.
    - Do not invent per-person amounts.
    - Clearly identify all figures as estimates based
      on the supplied assumptions.
    - Use the exact budget_status and within_budget values.

    OUTPUT FORMAT:

    # Trip Budget Report

    Include:

    1. Trip Overview
    2. Expense Breakdown (Markdown table)
    3. Total Estimated Expenditure
    4. Remaining Budget
    5. Budget Status
    6. Money-Saving Suggestions
    7. Important Assumptions

    Make the report concise, readable and user-friendly.

    IMPORTANT:
    Your job is to explain the calculation, not change it.
    """

    response = llm.invoke(prompt)

    return response.content
