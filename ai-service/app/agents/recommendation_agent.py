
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
    You are the Recommendation Agent of TripGenie.

    Analyze the existing itinerary and recommend 5-7
    relevant additional experiences if validation is valid.

    DESTINATION RESEARCH:
    {destination_context}

    BUDGET ANALYSIS:
    {budget_context}

    EXISTING ITINERARY:
    {itinerary_context}

    VALIDATION:
    {itinerary_validation_context}

    USER DETAILS:
    Destination: {destination}
    Interests: {", ".join(interests)}
    Group budget: {budget} {currency}
    Travelers: {travelers}
    Pace: {pace}

    RULES:

    - If validation is invalid, return an empty list.
    - Recommend specific, relevant places.
    - Do not invent business names or prices.
    - Use null for unknown costs and days.
    - Costs must be estimates, never verified live prices.
    - Do not calculate remaining budget.
    - Do not repeat activities already in the itinerary.
    - Categories must be Nature, Food, Adventure,
      Culture or Entertainment.
    - Return valid JSON only.
    - Do not use Markdown code fences.
    - Do not include explanations outside the JSON.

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
            if isinstance(block, dict) and block.get("type") == "text"
        )

    if not content or not content.strip():
        raise ValueError(
            "Recommendation Agent returned an empty response. "
            f"Metadata: {response.response_metadata}"
        )

    content = content.strip()

    content = re.sub(
        r"^```(?:json)?\s*",
        "",
        content,
        flags=re.IGNORECASE
    )
    content = re.sub(r"\s*```$", "", content)

    try:
        parsed_result = parser.parse(content)

    except OutputParserException as error:
        print("Recommendation Agent raw response:")
        print(repr(content))

        raise ValueError(
            "Recommendation Agent returned invalid JSON."
        ) from error

    return parsed_result.model_dump()
