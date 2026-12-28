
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

Generate a complete, practical, day-wise itinerary
covering exactly {duration} days.

==================================================
STRICT ACTIVITY COUNT RULES
==================================================

THIS IS A STRICT REQUIREMENT.

For EACH day:

- Target: 6 or 7 activities.
- Absolute maximum: 7 activities.
- Never generate 8, 9, 10 or more activities.
- Count every bullet as one activity.
- Breakfast counts as one activity.
- Lunch counts as one activity.
- Dinner counts as one activity.
- Each sightseeing attraction counts as one activity.
- Do not create separate extra activities for descriptions.
- Do not repeat an attraction to increase the count.
- If fewer than 6 practical activities are available,
  generate fewer rather than inventing places.

RECOMMENDED DAILY DISTRIBUTION:

Morning:
- One attraction.
- Breakfast.

Afternoon:
- One attraction.
- Lunch.

Evening:
- One or two attractions.
- Dinner.

Add only meaningful additional attractions when needed
to reach 6 or 7 activities.

Before responding, count the activity bullets for
every day and remove any activity beyond the seventh.

==================================================
MANDATORY ITINERARY STRUCTURE
==================================================

For every day:

## Day 1: Short descriptive title

### Morning
- **Actual Attraction Name:** Description.
- **Breakfast:** Meal suggestion.

### Afternoon
- **Actual Attraction Name:** Description.
- **Lunch:** Meal suggestion.

### Evening
- **Actual Attraction Name:** Description.
- **Dinner:** Meal suggestion.

Continue for exactly {duration} days.

==================================================
COMPLETENESS RULES
==================================================

1. Generate exactly {duration} days.
2. Start with Day 1 and continue sequentially.
3. Never skip a day.
4. Every day must contain Morning, Afternoon and Evening.
5. Include a short summary at the end.
6. Do not replace missing days with a conclusion.

==================================================
PLACE-SPECIFIC ITINERARY RULES
==================================================

1. Every sightseeing activity MUST mention a
   specific attraction or place name.

2. Use complete commonly recognized names.

Examples:
- Digha Mohana (Fish Market)
- Udaipur Beach
- Marine Aquarium and Research Centre (MARC)
- Amarabati Park
- Old Digha Sea Beach

3. Do not shorten actual place names unnecessarily.

4. Never use generic attraction names such as:
- Nearby beach
- Local market
- Nearby attraction
- Coastal area
- Local sightseeing

5. Prefer attractions found in Destination Agent research.

6. Never invent attractions, restaurants or businesses.

7. Recommend a named restaurant only when its name
   appears in Destination Agent research.

8. If no researched restaurant is available,
   suggest a general local food experience.

9. Every attraction must have its own bullet point.

10. Never combine multiple attractions in one bullet.

11. Each bullet must describe only one main place.

12. Keep meal suggestions separate from sightseeing.

==================================================
FRONTEND MARKDOWN FORMATTING RULES
==================================================

The TripGenie frontend parses the Markdown itinerary.

1. Use exactly these headings:

### Morning
### Afternoon
### Evening

2. Put every activity on a separate bullet line.

3. Start every activity with a bold title followed
   by a colon INSIDE the bold formatting.

4. Use this exact format:

- **Digha Mohana (Fish Market):** Explore the market.
- **Udaipur Beach:** Enjoy the coastal scenery.
- **Breakfast:** Enjoy a local breakfast.

5. Keep the description on the SAME LINE as its title.

6. Do not create nested description bullets.

7. Do not put multiple attractions in one bullet.

8. Do not add PLACE 1, PLACE 2 or placeholders.

9. Do not put budget explanations inside activity bullets.

10. Keep descriptions concise.

==================================================
PLANNING RULES
==================================================

1. Use Destination Agent research.
2. Use Budget Agent spending recommendations.
3. Group geographically nearby attractions.
4. Consider travel time between places.
5. Include meals and relaxation breaks.
6. Prioritize selected interests.
7. Match the requested travel pace.
8. Prefer practical activities compatible with the budget.
9. Avoid unnecessary repetition.

==================================================
BUDGET CONSISTENCY RULES
==================================================

- Treat Python budget calculation as the source of truth.
- Do not modify or recalculate its amounts.
- Do not invent accommodation rates or nights.
- Do not invent activity prices.
- Never claim prices are verified without evidence.
- Distinguish suggested activities from calculated expenses.
- Explain when the requested budget is insufficient.

==================================================
IMPORTANT
==================================================

- Do not invent verified opening hours.
- Do not claim live availability.
- Do not assume suggested places are verified.
- Clearly identify uncertain travel information.
- Do not exceed the requested trip duration.
- Avoid unnecessarily long descriptions.

==================================================
FINAL VALIDATION
==================================================

Before responding, verify:

1. Exactly {duration} days are present.
2. Every day has all three time sections.
3. Every day has no more than 7 activity bullets.
4. Every activity has a separate bullet.
5. Every attraction has its actual place name.
6. Meals are separate from sightseeing.
7. No fictional places or businesses are included.
8. No nested activity bullets are present.

Return a complete, readable Markdown itinerary.
"""

    response = llm.invoke(prompt)

    if isinstance(response.content, list):
        return "\n".join(
            block["text"]
            for block in response.content
            if isinstance(block, dict)
            and block.get("type") == "text"
        )

    return response.content
