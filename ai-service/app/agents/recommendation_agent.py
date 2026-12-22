
import os
from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.output_parsers import PydanticOutputParser

from app.schemas.recommendation import RecommendationResult

load_dotenv()

llm = ChatGroq(
    model="openai/gpt-oss-20b",
    temperature=0.1,
    max_tokens=2500,
    api_key=os.getenv("GROQ_API_KEY")
)

parser = PydanticOutputParser(
    pydantic_object=RecommendationResult
)


def recommendation_agent(
    destination: str,
    interests: list[str],
    budget: float,
    currency: str,
    travelers: int,
    pace: str,
    destination_context: str,
    budget_context: str,
    itinerary_context: str,
    itinerary_validation_context: str
):

    format_instructions = parser.get_format_instructions()

    prompt = f"""
    You are the Recommendation Agent of TripGenie,
    a multi-agent AI travel planning application.

    Your responsibility is to suggest relevant experiences
    that improve the user's existing travel itinerary.

    PREVIOUS AGENT RESULTS:

    Destination Agent Research:
    {destination_context}

    Budget Agent Analysis:
    {budget_context}

    Itinerary Agent Plan:
    {itinerary_context}

    Itinerary Validation Result:
    {itinerary_validation_context}

    USER DETAILS:

    Destination: {destination}
    Interests: {", ".join(interests)}
    Total group budget: {budget} {currency}
    Travelers: {travelers}
    Travel pace: {pace}

    YOUR MAIN TASKS:

    1. Analyze the existing itinerary.
    2. Check itinerary validation.
    3. If valid, recommend 5-7 relevant experiences.
    4. Prioritize places geographically close to planned destinations.
    5. Suggest local food and cultural experiences.
    6. Match recommendations to user interests.
    7. Suggest alternatives to existing activities.
    8. Explain why each recommendation is suitable.

    ITINERARY VALIDATION RULES:

    - If validation is invalid, return an empty recommendations list.
    - Explain that the itinerary is incomplete in the note.
    - Mention missing days when available.
    - Do not pretend the itinerary is complete.
    - If validation is valid, continue normally.

    STRICT BUDGET RULES:

    - Do not modify or recalculate existing expenses.
    - Do not calculate the remaining budget.
    - Do not claim recommendations fit within the budget.
    - Never subtract recommendation costs from the remaining budget.
    - Distinguish additional experiences from activities already included.
    - Never claim an activity is free unless established.
    - Do not invent prices.
    - If a reliable price is unavailable, use null for
      estimated_cost_per_person.
    - Mark uncertain prices as unverified.
    - Any supplied cost must be a clearly qualified estimate,
      not a verified live price.
    - estimated_cost_per_person must be a numeric amount
      in the user's selected currency, or null.

    LOCATION AND RELIABILITY RULES:

    - Prioritize recommendations near planned destinations.
    - Do not invent exact addresses or opening hours.
    - Do not claim current availability or booking status.
    - Avoid unrealistic travel between distant locations.
    - Clearly identify uncertain information.

    OUTPUT RULES:

    Return 5-7 recommendations if validation is valid.
    Each recommendation must contain:
    - name
    - category
    - reason
    - suggested_day
    - estimated_cost_per_person
    - price_status

    Categories should be one of:
    Nature, Food, Adventure, Culture, Entertainment.

    Use null for suggested_day or estimated cost when unknown.

    The note should contain budget considerations and practical
    suggestions. Do not calculate remaining budget.

    Return only data matching this schema:

    {format_instructions}
    """

    response = llm.invoke(prompt)

    parsed_result = parser.parse(response.content)

    return parsed_result.model_dump()
