
import os
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

load_dotenv()

llm = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite",
    google_api_key=os.getenv("GEMINI_API_KEY"),
    max_output_tokens=4000
)


def itinerary_agent(
    destination: str,
    duration: int,
    travelers: int,
    budget: float,
    currency: str,
    interests: list[str],
    pace: str,
    destination_context: str,
    budget_context: str,
    budget_calculation: dict
):
    prompt = f"""
    You are the Itinerary Planning Agent of TripGenie.

    You are part of a multi-agent AI travel planning system.

    OTHER AGENT RESULTS:

    Destination Agent Research:
    {destination_context}

    Budget Agent Analysis:
    {budget_context}

    PYTHON BUDGET CALCULATION (SOURCE OF TRUTH):

    {budget_calculation}

    USER TRAVEL DETAILS:

    Destination: {destination}
    Duration: {duration} days
    Travelers: {travelers}
    Total group budget: {budget} {currency}
    Interests: {", ".join(interests)}
    Travel pace: {pace}

    YOUR MAIN OBJECTIVE:

    Generate a COMPLETE day-wise itinerary covering
    ALL requested {duration} days.

    MANDATORY ITINERARY STRUCTURE:

    For EVERY day, generate these three sections:

    Morning:
    - Activities and attractions
    - Suggested meal or breakfast

    Afternoon:
    - Nearby attractions
    - Lunch and relaxation break

    Evening:
    - Evening activities
    - Dinner or local food experience

    COMPLETENESS RULES:

    1. Generate exactly {duration} days.
    2. Start with Day 1 and continue sequentially.
    3. Never skip any day.
    4. Never stop after generating only the first few days.
    5. Every day must contain Morning, Afternoon and Evening.
    6. Keep each day's description concise but useful.
    7. Include a heading for every day, using this format:
       Day 1, Day 2, Day 3, etc.
    8. Include a short summary at the end.
    9. Do not replace missing days with a conclusion.

    PLANNING RULES:

    1. Use the Destination Agent's research.
    2. Use the Budget Agent's estimated spending limits.
    3. Group geographically nearby attractions.
    4. Consider travel time between destinations.
    5. Include meals and relaxation breaks.
    6. Prioritize the user's selected interests.
    7. Match the requested travel pace.
    8. Plan activities that are reasonably compatible
       with the supplied budget.
    9. If the budget assumptions conflict, explain why.

    BUDGET CONSISTENCY RULES:

    - Treat the Python budget calculation as the
      single source of truth for calculated expenses.
    - Do not modify or recalculate its expense amounts.
    - Do not invent accommodation rates or the number
      of accommodation nights.
    - Do not invent activity prices or claim they
      are verified.
    - Do not claim the itinerary costs exactly the
      calculated total unless its actual activities
      and expenses have been independently calculated.
    - Do not assume the entire remaining budget
      is available for additional activities.
    - Clearly distinguish suggested activities from
      calculated expenses.

    IMPORTANT:

    - Do not invent verified opening hours or live prices.
    - Do not claim that prices are verified.
    - Do not exceed the requested trip duration.
    - Do not assume suggested places are verified.
    - Clearly identify uncertain travel information.
    - Avoid unnecessary long descriptions.

    FINAL CHECK:

    Before responding, verify that all {duration} days
    are present and each day has Morning, Afternoon
    and Evening sections.

    Return a complete, readable itinerary in Markdown.
    """

    response = llm.invoke(prompt)
    
    if isinstance(response.content, list):
        return "\n".join(
        block["text"]
        for block in response.content
        if isinstance(block, dict) and block.get("type") == "text"
    )

    return response.content
