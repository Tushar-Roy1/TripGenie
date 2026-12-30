
import os
import re

from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.output_parsers import PydanticOutputParser
from langchain_core.exceptions import OutputParserException

from app.schemas.recommendation import RecommendationResult

load_dotenv()

llm = ChatGroq(
    model="openai/gpt-oss-20b",
    temperature=0.1,
    max_tokens=4000,
    reasoning_effort="low",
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
    an intelligent AI travel planning application.

    Your responsibility is to recommend 5-7 additional
    experiences that are relevant to the user's destination,
    interests, budget and existing itinerary.

    Only recommend experiences that are geographically
    relevant and practical for this particular trip.

    DESTINATION RESEARCH:

    {destination_context}

    BUDGET ANALYSIS:

    {budget_context}

    EXISTING ITINERARY:

    {itinerary_context}

    ITINERARY VALIDATION:

    {itinerary_validation_context}

    USER DETAILS:

    Destination: {destination}
    Interests: {", ".join(interests)}
    Group budget: {budget} {currency}
    Travelers: {travelers}
    Travel pace: {pace}

    ==========================================
    IMPORTANT GEOGRAPHICAL RELEVANCE RULES
    ==========================================

    1. Every recommendation MUST be located in the
       selected destination or its immediate surrounding area.

    2. Do not recommend places in distant cities,
       states or regions.

    3. Do not recommend destinations that require
       a separate long-distance journey.

    4. Consider realistic local travel distance and
       accessibility from the selected destination.

    5. Use DESTINATION RESEARCH as the primary source
       for identifying relevant places.

    6. If a place cannot be established as relevant
       to the selected destination, do not recommend it.

    7. Do not assume that two places are nearby just
       because they are in the same state.

    Example:

    If the destination is Digha:

    Suitable recommendation areas may include:
    - Digha
    - Nearby coastal areas around Digha
    - Shankarpur
    - Udaipur Beach
    - Talsari Beach

    Do NOT recommend:
    - Sundarbans Eco-Tour
    - Kolkata Heritage Walk
    - Other distant destinations

    These examples illustrate geographical relevance.
    Always use the actual destination and research
    supplied for the current request.

    
==========================================
RECOMMENDATION RULES
==========================================

- If itinerary validation is invalid, return an empty list.

- Recommend 5-7 additional experiences only when
  suitable options are supported by the available research.

- Every recommendation must add something new
  to the user's existing itinerary.

- Carefully compare every proposed recommendation
  against the EXISTING ITINERARY before including it.

DUPLICATE EXCLUSION RULES:

1. Never recommend an attraction already included
   in the existing itinerary.

2. Compare actual place names, not just exact text.

3. Treat alternative names, shortened names,
   spelling variations and commonly used names
   for the same attraction as duplicates.

4. Do not recommend an existing attraction again
   under a different category or description.

5. Do not recommend an experience that is already
   explicitly included in the itinerary.

6. Do not recommend a restaurant already included
   in the itinerary.

7. Before returning JSON, perform a final comparison
   between all recommendations and the existing itinerary.

8. If a proposed recommendation is already present,
   remove it and replace it with a genuinely different
   researched experience.

9. Never invent a replacement just to reach 5-7 items.

OTHER RULES:

- Recommend specific and destination-relevant places.
- Prioritize the user's selected interests.
- Consider the user's budget and travel pace.
- Use destination research as the primary source.
- Do not invent business names or attractions.
- Do not invent prices or claim live price verification.
- Use null for unknown costs and suggested days.
- Costs must be estimates, never verified live prices.
- Do not calculate remaining budget.
- Do not claim an activity is available without evidence.
- Categories must be one of:
  Nature, Food, Adventure, Culture or Entertainment.
- Do not recommend activities that conflict with
  the trip's duration or travel pace.
- Avoid unnecessary duplication of similar experiences.


    ==========================================
    OUTPUT RULES
    ==========================================

    - Return valid JSON only.
    - Do not use Markdown code fences.
    - Do not include explanations outside the JSON.
    - Follow the Pydantic output schema exactly.

    Required output format:

    {format_instructions}
    """

    response = llm.invoke(prompt)

    # Debug Groq response
    print("\n========== GROQ RESPONSE DEBUG ==========")
    print("Content:", repr(response.content))
    print("Response metadata:", response.response_metadata)
    print("Usage metadata:", response.usage_metadata)
    print("========== END GROQ DEBUG ==========\n")

    content = response.content

    if isinstance(content, list):
        content = "\n".join(
            block["text"]
            for block in content
            if isinstance(block, dict)
            and block.get("type") == "text"
        )

    if not content or not content.strip():
        raise ValueError(
            "Recommendation Agent returned an empty response. "
            f"Metadata: {response.response_metadata}"
        )

    content = content.strip()

    # Remove Markdown code fences if the model adds them
    content = re.sub(
        r"^```(?:json)?\s*",
        "",
        content,
        flags=re.IGNORECASE
    )

    content = re.sub(
        r"\s*```$",
        "",
        content
    )

    try:
        parsed_result = parser.parse(content)

    except OutputParserException as error:
        print("Recommendation Agent raw response:")
        print(repr(content))

        raise ValueError(
            "Recommendation Agent returned invalid JSON."
        ) from error

    print("\n[DONE] Recommendation Agent parsing successful.")

    return parsed_result.model_dump()
