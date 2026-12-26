
from langchain_google_genai import ChatGoogleGenerativeAI
from dotenv import load_dotenv
import os

load_dotenv()

# Initialize Gemini LLM
llm = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite",
    google_api_key=os.getenv("GEMINI_API_KEY")
)


def destination_agent(destination: str, interests: list[str]):
    prompt = f"""
    You are the Destination Research Agent of TripGenie.

    Your task is to analyze the user's travel destination.

    Destination: {destination}
    User interests: {", ".join(interests)}

    Provide:
    1. A short introduction to the destination.
    2. Best experiences based on the user's interests.
    3. Recommended areas or attractions to explore.
    4. Practical travel tips.

    Keep the response clear, useful and personalized.

    Do not invent live prices, opening hours or availability.
    """

    response = llm.invoke(prompt)

    if isinstance(response.content, list):
        return "\n".join(
            block["text"]
            for block in response.content
            if isinstance(block, dict) and block.get("type") == "text"
        )

    return response.content
