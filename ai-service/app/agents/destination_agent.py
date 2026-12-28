
from langchain_google_genai import ChatGoogleGenerativeAI
from dotenv import load_dotenv
import os

load_dotenv()

llm = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite",
    google_api_key=os.getenv("GEMINI_API_KEY"),
    temperature=0.2,
    max_output_tokens=3000
)


def destination_agent(destination: str, interests: list[str]):

    prompt = f"""
    You are the Destination Research Agent of TripGenie.

    Your responsibility is to research REAL and SPECIFIC
    places that travelers can visit.

    DESTINATION: {destination}
    USER INTERESTS: {", ".join(interests)}

    IMPORTANT RESEARCH REQUIREMENTS:

    1. DESTINATION OVERVIEW
    Give a short introduction to the destination.

    2. SPECIFIC TOURIST ATTRACTIONS
    Provide 10-15 specific attractions whenever possible.

    For every attraction include:
    - Exact place name
    - Category
    - What visitors can experience there
    - Area or locality

    Examples of categories:
    Beach, Nature, Culture, History, Adventure,
    Entertainment and Sightseeing.

    3. FOOD AND RESTAURANTS
    Recommend specific named restaurants, cafes or
    food establishments only when you can identify them
    reliably.

    Never invent restaurant names.

    4. GEOGRAPHICAL GROUPING
    Group attractions that are geographically close.

    5. INTEREST-BASED RECOMMENDATIONS
    Prioritize places relevant to the user's interests.

    6. PRACTICAL TRAVEL TIPS
    Include useful destination-specific information.

    STRICT RULES:

    - Use actual place names, not generic descriptions.
    - Do not invent attractions or businesses.
    - Do not invent addresses, opening hours or prices.
    - Clearly mention when information is uncertain.
    - Avoid generic recommendations such as
      "visit a nearby beach" when a specific place
      can be identified.

    Return clear, structured Markdown.
    """

    response = llm.invoke(prompt)

    if isinstance(response.content, list):
        return "\n".join(
            block["text"]
            for block in response.content
            if isinstance(block, dict) and block.get("type") == "text"
        )

    return response.content
