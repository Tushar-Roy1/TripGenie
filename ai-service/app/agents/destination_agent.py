
from langchain_groq import ChatGroq
from dotenv import load_dotenv
import os

load_dotenv()

# Initialize Groq LLM
llm = ChatGroq(
    model="openai/gpt-oss-20b",
    temperature=0.3,
    api_key=os.getenv("GROQ_API_KEY")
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

    return response.content
